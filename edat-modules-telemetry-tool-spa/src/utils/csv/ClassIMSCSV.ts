import { saveAs } from "file-saver";
import formatCSVData from "./formatCSVData";

class IMSCSV {
  csv: any;
  data: any;
  filename: string;
  constructor(data: any, filename: string) {
    this.data = data;
    this.csv = formatCSVData(data);
    this.filename = filename;
  }

  download() {
    if (!this.data.rows.length) return;
    const blob = new Blob([this.csv], { type: "text/csv;charset=utf-8" });
    saveAs(blob, `${this.filename}.csv`);
  }
}

export default IMSCSV;
