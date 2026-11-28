// Site-wide configuration — update these when deploying or changing services.
const CONFIG = {
  // Backend contact form endpoint (Cloudflare Worker, see backend/)
  contactEndpoint: 'https://contact.rfoo1250.workers.dev/contact',

  // Email obfuscation — split to keep address out of static HTML
  emailUser:   'rfoo1',
  emailDomain: 'asu.edu',

  // Journey data source
  journeyJsonPath: './frontend/data/json/journey.json',

  // Publications data source
  publicationsJsonPath: './frontend/data/json/publications.json',
};
