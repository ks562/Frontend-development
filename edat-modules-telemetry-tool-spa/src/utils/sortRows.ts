const sortRows = (
  rows: any[],
  headerField: string,
  ascDesc: "asc" | "desc",
  getValueCallback: (value: string, headerField: string) => any,
  useDataColumn = false
): any[] => {
  return rows.sort((a, b) => {
    const valA = getValueCallback(
      useDataColumn ? a[headerField].data : a[headerField],
      headerField
    );
    const valB = getValueCallback(
      useDataColumn ? b[headerField].data : b[headerField],
      headerField
    );

    if (ascDesc === "asc") {
      if (typeof valA === "number" && typeof valB === "number")
        return valA - valB;

      if (valA === "N/A") return -1;
      if (valB === "N/A") return 1;
      if (valA < valB) return -1;
      if (valA > valB) return 1;

      return 0;
    }

    if (typeof valA === "number" && typeof valB === "number")
      return valB - valA;

    if (valA === "N/A") return 1;
    if (valB === "N/A") return -1;
    if (valA > valB) return -1;
    if (valA < valB) return 1;

    return 0;
  });
};

export default sortRows;
