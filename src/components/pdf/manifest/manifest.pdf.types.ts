export interface ManifestPDFStock {
  vessel: string;
  stockId: string;
  station: string;
  arrivalDate: string; // already formatted, e.g. 12/12/2026
  supplier: string;
  poNo: string;
  pkgs: number;
  weight: number;
  cbm: number;
  value: number;
  status: string;
}

export interface ManifestPDFData {
  manifestNumber: string;

  // Manifest details
  client: string;
  vessel: string;
  stationCode: string;
  mode: string;
  originAirportCode: string;
  activation: string;
  deadline: string;
  customerPoRef: string;
  stockOrigin: boolean;

  // Consignee details
  consignee: string;
  country: string; // country NAME, not the code
  destinationAirportCode: string;
  email: string;
  telephone: string;
  consigneeAddress: string;
  notifyParty: string;

  stocks: ManifestPDFStock[];
  generatedBy?: string;
}