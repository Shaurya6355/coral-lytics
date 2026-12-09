"""Coral-lytics v5 data prep. Usage: python scripts/prep_v5.py <csv> <outdir>.
Writes samples.json, regions.json, world_years.json, details.json.
Input: the team's cleaned CSV (bleaching_cleaned.csv), which has a Bleaching_Severity column.
v5 rules: each survey's class comes only from Bleaching_Severity (none/mild/moderate/severe).
Bleaching percentages are never read or written. When several surveys are combined
(region-year, site-year), the class is the most common one; ties go to the more severe class.
Reef Check substrate pairs are collapsed (keep the Hard Coral row).
details.json includes `tur`, the Turbidity column: Kd490 with a 100-km buffer, in m-1
(BCO-DMO dataset 773466, parameter table)."""
import json, re, numpy as np, pandas as pd
import sys
CSV=sys.argv[1]  # e.g. data-raw/bleaching_cleaned.csv
OUT=sys.argv[2]  # e.g. public/data
d=pd.read_csv(CSV,na_values=['nd'],low_memory=False)
d['hc']=(d.Substrate_Name=='Hard Coral').astype(int)
rc=d[d.Data_Source=='Reef_Check'].sort_values(['Sample_ID','hc'],ascending=[True,False]).drop_duplicates('Sample_ID')
S=pd.concat([rc,d[d.Data_Source!='Reef_Check']])
S['Ecoregion_Name']=S.Ecoregion_Name.fillna('Unassigned eco-region')
SEV={'none':0,'mild':1,'moderate':2,'severe':3}
S['cls']=S.Bleaching_Severity.astype(str).str.strip().str.lower().map(SEV)
S=S[S.cls.notna()&S.Date_Year.notna()&S.Date_Month.notna()&S.Date_Day.notna()].copy()
S['cls']=S.cls.astype(int)
def dom(c):
    vc=c.value_counts(); return int(vc[vc==vc.max()].index.max())  # most common class; ties go to the more severe
S['date']=(S.Date_Year.astype(int)*10000+S.Date_Month.astype(int)*100+S.Date_Day.astype(int))
S['imp']=S.Data_Source.isin(['Donner','Safaie','Setiawan'])&(S.Date_Day==15)
S=S.sort_values(['date','Site_ID']).reset_index(drop=True)
print('samples with bleaching value',len(S),'sites',S.Site_ID.nunique(),'regions',S.Ecoregion_Name.nunique())
slug=lambda t:re.sub(r'[^a-z0-9]+','-',t.lower()).strip('-')
sid=sorted(S.Site_ID.unique()); sidx={x:i for i,x in enumerate(sid)}
first=S.groupby('Site_ID').first()
regs=sorted(S.Ecoregion_Name.unique()); ridx={r:i for i,r in enumerate(regs)}
srcs=sorted(S.Data_Source.unique()); srci={x:i for i,x in enumerate(srcs)}
s=lambda v:'' if pd.isna(v) else str(v).strip()
coord=first.Latitude_Degrees.round(4).astype(str)+','+first.Longitude_Degrees.round(4).astype(str)
cg={c:i for i,c in enumerate(sorted(set(coord)))}
sites=dict(id=[int(x) for x in sid],lat=[round(float(first.loc[x,'Latitude_Degrees']),4) for x in sid],lon=[round(float(first.loc[x,'Longitude_Degrees']),4) for x in sid],
 name=[s(first.loc[x,'Site_Name']) for x in sid],place=[s(first.loc[x,'City_Town_Name']) or s(first.loc[x,'State_Island_Province_Name']) for x in sid],
 country=[s(first.loc[x,'Country_Name']) for x in sid],region=[ridx[first.loc[x,'Ecoregion_Name']] for x in sid],cg=[cg[coord.loc[x]] for x in sid])
def col(c,k=1): return [None if pd.isna(v) else round(float(v),k) for v in S[c]]
samples=dict(sid=[int(x) for x in S.Sample_ID],site=[sidx[x] for x in S.Site_ID],date=S.date.tolist(),cls=S.cls.tolist(),src=[srci[x] for x in S.Data_Source],imp=S.imp.astype(int).tolist(),
 depth=col('Depth_m'),ssta=col('SSTA',2),dhw=col('TSA_DHW',2))
S['yr']=S.Date_Year.astype(int);S['mo']=S.Date_Month.astype(int)
# details aligned to samples order
def tab(c,lim=None):
    vals=[s(v)[:lim] if lim else s(v) for v in S[c]]; u=sorted(set(vals)); ix={x:i for i,x in enumerate(u)}; return u,[ix[v] for v in vals]
eu,ei=tab('Exposure'); cu,ci=tab('Bleaching_Comments',170)
det=dict(expT=eu,exp=ei,comT=cu,com=ci,smin=col('SSTA_Minimum',2),smax=col('SSTA_Maximum',2),tur=col('Turbidity',4))
json.dump(det,open(f'{OUT}/details.json','w'),separators=(',',':'))
R=[]
for name in regs:
    r=S[S.Ecoregion_Name==name]; lon=r.Longitude_Degrees; cr=lon.max()-lon.min()>180
    l360=lon%360; w,e=(float(l360.min()),float(l360.max())) if cr else (float(lon.min()),float(lon.max()))
    m=r.groupby(['yr','mo']).agg(n=('cls','size'),ssta=('SSTA','mean'))
    R.append(dict(id=ridx[name],name=name,slug=slug(name),realm=s(r.Realm_Name.iloc[0]),ocean=s(r.Ocean_Name.iloc[0]),countries=sorted({s(c) for c in r.Country_Name if s(c)}),
     surveys=int(len(r)),sites=int(r.Site_ID.nunique()),first=int(r.yr.min()),last=int(r.yr.max()),
     bbox=[round(w-1,2),round(float(r.Latitude_Degrees.min())-1,2),round(e+1,2),round(float(r.Latitude_Degrees.max())+1,2)],lon360=bool(cr),
     center=[round(float(np.median(l360 if cr else lon)),2),round(float(r.Latitude_Degrees.median()),2)],
     yearly=[[int(y),int(v.n),int(v.sev),int(v.dom)] for y,v in r.assign(sv=(r.cls==3).astype(int)).groupby('yr').agg(n=('cls','size'),sev=('sv','sum'),dom=('cls',dom)).iterrows()],
     monthly=[[int(y),int(mm),int(v.n),None if pd.isna(v.ssta) else round(float(v.ssta),2)] for (y,mm),v in m.iterrows()]))
# world by year: per site-year dominant class
g=S.groupby(['yr','Site_ID']).agg(cls=('cls',dom),n=('cls','size')).reset_index()
wy={}
for y,gg in g.groupby('yr'):
    wy[int(y)]=[[round(float(first.loc[x,'Longitude_Degrees']),2),round(float(first.loc[x,'Latitude_Degrees']),2),int(c)] for x,c in zip(gg.Site_ID,gg.cls)]
ys=sorted(wy); print('year site counts',{y:len(wy[y]) for y in ys if y in (1998,2005,2010,2016,2019)})
json.dump(dict(sites=sites,samples=samples,sources=srcs),open(f'{OUT}/samples.json','w'),separators=(',',':'))
json.dump(R,open(f'{OUT}/regions.json','w'),separators=(',',':'))
json.dump(wy,open(f'{OUT}/world_years.json','w'),separators=(',',':'))
h=[r for r in R if r['slug'].startswith('hispaniola')][0]
print('HISPANIOLA',h['name'],h['sites'],'sites',h['surveys'],'surveys',h['first'],h['last'],'id',h['id'])
oct05=S[(S.Ecoregion_Name==h['name'])&(S.yr==2005)&(S.mo==10)]
print('Oct 2005 samples',len(oct05),'distinct coords',oct05.groupby([oct05.Latitude_Degrees.round(4),oct05.Longitude_Degrees.round(4)]).ngroups,'sites',oct05.Site_ID.nunique())
print('regions list n',len(R))
