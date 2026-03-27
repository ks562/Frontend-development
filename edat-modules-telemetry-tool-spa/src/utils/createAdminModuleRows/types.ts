export type DataColumn = {
  data: string | number;
  display: any;
  tooltip?: any;
};

export interface AdminModuleRow {
  packageID: DataColumn;
  repoName: DataColumn;
  edatModule: DataColumn;
  deleteButton: DataColumn;
}
