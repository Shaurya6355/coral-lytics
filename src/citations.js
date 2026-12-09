// Citations dialog. SPEC.md section 10.
import { state } from './state.js';

function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
function item(label, citation, doi) {
  return `<div class="citem"><b>${esc(label)}</b>${citation ? esc(citation) : ''}${doi ? ` <a href="${esc(doi)}" target="_blank" rel="noopener">${esc(doi)}</a>` : ''}</div>`;
}

const NOS = 'NOAA National Ocean Service.', CRW = 'NOAA Coral Reef Watch.';
const LEARN_SOURCES = [
  ['Are corals animals or plants?', NOS, 'https://oceanservice.noaa.gov/facts/coral.html'],
  ['Corals Tutorial: What is Zooxanthellae?', NOS, 'https://oceanservice.noaa.gov/education/tutorial_corals/coral02_zooxanthellae.html'],
  ['What is coral bleaching?', NOS, 'https://oceanservice.noaa.gov/facts/coral_bleach.html'],
  ['SST Anomaly Product (Version 3.1)', CRW, 'https://coralreefwatch.noaa.gov/product/5km/index_5km_ssta.php'],
  ['Degree Heating Week Product (Version 3.1)', CRW, 'https://coralreefwatch.noaa.gov/product/5km/index_5km_dhw.php'],
  ['5km Methodology', CRW, 'https://coralreefwatch.noaa.gov/product/5km/methodology.php'],
  ['Overview of distribution patterns of zooxanthellate Scleractinia (eco-regions)', 'Veron, J., Stafford-Smith, M., DeVantier, L., & Turak, E. (2015). Frontiers in Marine Science 1, 81.', 'https://doi.org/10.3389/fmars.2014.00081'],
  ['Corals Tutorial: Importance of Coral Reefs', NOS, 'https://oceanservice.noaa.gov/education/tutorial_corals/coral07_importance.html'],
];

// Ocean Image Bank photos in Learn More. Credit format: PHOTOGRAPHER / OCEAN IMAGE BANK.
const PHOTOS = [
  ['Macro coral polyps', 'Katerina Katopis'],
  ['Coral bleaching in the Maldives, 2016', 'The Ocean Agency'],
  ['Shallow coral reef, Ras Mohammed Marine Park, Egypt', 'Alex Mustard'],
];

function buildBody() {
  const src = state.SRC;
  let h = '';
  if (src && src.database) {
    h += item(src.database.label, src.database.citation, src.database.doi);
  }
  if (src && src.environment) {
    h += item('CoRTAD v6 (survey temperature values)', src.environment.citation, src.environment.doi);
  }
  (src && src.survey_sources || []).forEach(s => { h += item(s.label, s.citation, s.doi); });
  h += item('NOAA Coral Reef Watch v3.1 (live daily and monthly temperature)',
    'Skirving, W., Marsh, B., De La Cour, J. L., Liu, G., Harris, A., Maturi, E., Geiger, E. F., & Eakin, C. M. (2020). CoralTemp and the Coral Reef Watch coral bleaching heat stress product suite, version 3.1. Remote Sensing, 12(23), 3856.',
    'https://doi.org/10.3390/rs12233856');
  h += item('cmocean "balance" colour scale',
    'Thyng, K. M., Greene, C. A., Hetland, R. D., Zimmerle, H. M., & DiMarco, S. F. (2016). True colors of oceanography: Guidelines for effective and accurate colormap selection. Oceanography, 29(3), 9-13.',
    'https://doi.org/10.5670/oceanog.2016.66');
  h += item('Natural Earth (land outlines)', 'Free vector and raster map data. Public domain.', 'https://www.naturalearthdata.com');
  h += '<h3>Learn More photos</h3>';
  PHOTOS.forEach(([title, who]) => { h += item(title, `${who} / Ocean Image Bank`); });
  h += '<h3>Learn More sources</h3>';
  LEARN_SOURCES.forEach(([label, publisher, url]) => { h += item(label, publisher, url); });
  return h;
}

export function initCitations() {
  const link = document.getElementById('cite-link');
  const modal = document.getElementById('cite-modal');
  const body = document.getElementById('cite-body');
  const close = document.getElementById('cite-close');
  if (!link || !modal) return;
  const open = () => { body.innerHTML = buildBody(); modal.classList.add('open'); close.focus(); };
  const hide = () => { modal.classList.remove('open'); link.focus(); };
  link.addEventListener('click', open);
  link.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  close.addEventListener('click', hide);
  modal.addEventListener('click', e => { if (e.target === modal) hide(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('open')) hide(); });
}
