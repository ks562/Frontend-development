const formatCSVData = ({ headers, rows }: { headers: string[]; rows: any[] }) =>
  `${headers.join(",")}\n${rows.map((row) => row.join(",")).join("\n")}`;

export default formatCSVData;
