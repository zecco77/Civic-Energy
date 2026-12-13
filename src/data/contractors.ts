// Chicago contractors listed by Civic Energy. Listings only: none of these companies
// is a verified Civic partner yet, so no ratings, review counts or license numbers are shown.
// Owners should confirm an active license in the City of Chicago lookup before hiring.

export type ContractorCategory =
  | 'HVAC Upgrades'
  | 'Lighting and Controls'
  | 'Building Envelope'
  | 'Energy Auditors';

export interface ContractorListing {
  id: string;
  name: string;
  category: ContractorCategory;
  typicalProject: string;
  link: string;
}

export const LICENSE_LOOKUP_URL = 'https://webapps1.chicago.gov/licensedcontractors/active';
export const CIVIC_EMAIL = 'zecco@civic-energy.com';

export const CONTRACTOR_DIRECTORY: ContractorListing[] = [
  { id: 'hvac-1', name: 'Deljo Heating & Cooling', category: 'HVAC Upgrades', typicalProject: 'Furnace, boiler and AC replacement, tune-ups', link: 'https://www.deljoheating.com/' },
  { id: 'hvac-2', name: 'Four Seasons Heating, Air Conditioning, Plumbing & Electric', category: 'HVAC Upgrades', typicalProject: 'Heating, cooling and water heater work', link: 'https://www.fourseasonsheatingcooling.com/' },
  { id: 'hvac-3', name: 'ARS / Rescue Rooter Illinois', category: 'HVAC Upgrades', typicalProject: 'HVAC service and replacement', link: 'https://www.ars.com/chicago' },
  { id: 'lighting-1', name: 'Eco Engineering Inc.', category: 'Lighting and Controls', typicalProject: 'LED retrofits and lighting controls', link: 'https://www.ecoengineering.com/' },
  { id: 'lighting-2', name: 'Chicago Lightworks', category: 'Lighting and Controls', typicalProject: 'Commercial LED lighting', link: 'https://www.chicagolightworks.com/' },
  { id: 'lighting-3', name: 'Midwest Light Energy', category: 'Lighting and Controls', typicalProject: 'LED upgrades', link: 'https://midwestlightenergy.com/' },
  { id: 'envelope-1', name: 'USA Insulation of Chicago', category: 'Building Envelope', typicalProject: 'Insulation for existing buildings', link: 'https://www.usainsulation.net/chicago/' },
  { id: 'envelope-2', name: 'Green Attic Insulation', category: 'Building Envelope', typicalProject: 'Attic insulation and air sealing', link: 'https://greenattic.com/' },
  { id: 'envelope-3', name: 'Dr. Energy Saver Chicago', category: 'Building Envelope', typicalProject: 'Insulation, sealing, energy audits', link: 'https://www.drenergysaver.com/' },
  { id: 'auditors-1', name: 'Priority Energy', category: 'Energy Auditors', typicalProject: 'Energy audits and efficiency projects', link: 'https://www.priorityenergy.com/' },
  { id: 'auditors-2', name: 'Chicago Energy Consultants', category: 'Energy Auditors', typicalProject: 'Energy consulting', link: 'https://www.chicagoenergyconsultants.com/' },
  { id: 'auditors-3', name: 'Certasun', category: 'Energy Auditors', typicalProject: 'Energy assessments, solar', link: 'https://certasun.com/' },
];

// Which contractor category fixes each recommended action, and where its rebate comes from.
export const ACTION_ROUTING: { title: string; category: ContractorCategory | null; note: string }[] = [
  { title: 'LED Retrofit & Smart Controls', category: 'Lighting and Controls', note: 'ComEd lighting incentives' },
  { title: 'HVAC Rooftop Unit (RTU) Optimization', category: 'HVAC Upgrades', note: 'ComEd HVAC incentives' },
  { title: 'Building Envelope Sealing & Insulation', category: 'Building Envelope', note: 'Peoples Gas rebates' },
  { title: 'Building Automation System (BAS) Upgrade', category: 'Energy Auditors', note: 'Start with a retro-commissioning study' },
  { title: 'High-Efficiency Boiler Replacement', category: 'HVAC Upgrades', note: 'Peoples Gas rebates' },
  { title: 'Variable Frequency Drives (VFDs)', category: 'HVAC Upgrades', note: 'ComEd motor and drive incentives' },
  { title: 'Commercial Solar PV Installation', category: 'Energy Auditors', note: 'Solar installer partners coming soon' },
  { title: 'Domestic Hot Water (DHW) Electrification', category: 'HVAC Upgrades', note: 'ComEd heat pump incentives' },
];

export function quoteRequestText(opts: { building: string; address?: string; action: string; contractor?: string; budget?: string }) {
  return [
    `Quote request via Civic Energy`,
    ``,
    `Building: ${opts.building}${opts.address ? ` (${opts.address})` : ''}`,
    `Work needed: ${opts.action}`,
    opts.contractor ? `Contractor requested: ${opts.contractor}` : null,
    opts.budget ? `Civic estimate: ${opts.budget}` : null,
    ``,
    `Please confirm your City of Chicago license number, insurance, and the utility rebates you can file for this work.`,
  ].filter((l) => l !== null).join('\n');
}
