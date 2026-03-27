import { ColumnHeaders } from "@elilillyco/ims-shared-components";
import { findIndex } from "lodash";

const getRowValue = (
  row: any[],
  object: ColumnHeaders[],
  valueTofind: string
) => {
  return row[findIndex(object, (item) => item.field === valueTofind)];
};

export default getRowValue;
