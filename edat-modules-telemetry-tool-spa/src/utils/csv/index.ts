import IMSCSV from "./ClassIMSCSV";

const createCSV = (data: any, filename: string) => new IMSCSV(data, filename);

export default createCSV;
