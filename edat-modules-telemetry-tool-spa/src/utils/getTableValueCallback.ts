// const LIMIT_VALUES = [
//   "roles",
//   "environments",
//   "locales",
//   "contentTypes",
//   "entries",
// ];
const getValueCallback = (value: string, headerField: string): any => {
  // if (headerField === "spaceTier") {
  //   return parseInt(value.replace(/\D/g, ""));
  // }

  // if (LIMIT_VALUES.includes(headerField)) {
  //   return parseInt(value.split("of")[0]);
  // }

  return value;
};

export default getValueCallback;
