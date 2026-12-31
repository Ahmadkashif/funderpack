// What a city asks a CDBG public service program to report.
// Written by us from two city documents, read 2026-12-31. HUD's own pages refused our reader, so they were not checked.
export const CDBG_SOURCES = [
  { title: 'Town of Manchester, CT: public service quarterly report, April 2025', url: 'https://www.manchesterct.gov/files/assets/public/v/1/planning/documents/su-public-service-april-2025.pdf', read: '2026-12-31' },
  { title: 'City of Boise: beneficiary data reporting definitions', url: 'https://www.cityofboise.org/media/17532/beneficiary-data-reporting-definitions-final.pdf', read: '2026-12-31' },
] as const

export const RACES = [
  { value: 'white', label: 'White' }, { value: 'black', label: 'Black or African American' }, { value: 'asian', label: 'Asian' },
  { value: 'native', label: 'American Indian or Alaska Native' }, { value: 'pacific', label: 'Native Hawaiian or Other Pacific Islander' },
  { value: 'native_white', label: 'American Indian or Alaska Native and White' }, { value: 'asian_white', label: 'Asian and White' },
  { value: 'black_white', label: 'Black or African American and White' }, { value: 'native_black', label: 'American Indian or Alaska Native and Black or African American' },
  { value: 'other_multi', label: 'Other multi-racial' },
] as const
export const INCOMES = [
  { value: 'extremely_low', label: 'Extremely low income', hint: 'Up to 30% of area median income' },
  { value: 'low', label: 'Low income', hint: 'Above 30% and up to 50%' },
  { value: 'moderate', label: 'Moderate income', hint: 'Above 50% and up to 80%' },
  { value: 'above', label: 'Above moderate income', hint: 'Above 80%' },
] as const
