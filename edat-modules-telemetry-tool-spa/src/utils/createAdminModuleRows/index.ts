import { AdminModuleRow, DataColumn } from "./types";

const dataColumn = (data: string | number): DataColumn => ({
  data,
  display: data,
});

const deleteButton = (id: string, repoName: string, edatModule: string) => {
  return {
    data: `${id} of ${repoName} of ${edatModule}`,
    display: `<button class="lds-button-base lds-button" tag="button"> Delete this module </button>`,
  };
};

const createAdminModuleRows = (modules: any): AdminModuleRow[] => {
  const x = modules.map((module: any) => {
    const { packageID, repoName, edatModule } = module;

    const newObj = {
      id: dataColumn(packageID),
      repoName: dataColumn(repoName),
      edatModule: dataColumn(edatModule),
      deleteButton: deleteButton(packageID, repoName, edatModule),
    };
    return newObj;
  });
  return x;
};

export default createAdminModuleRows;
