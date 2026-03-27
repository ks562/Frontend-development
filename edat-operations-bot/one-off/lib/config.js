function assertEnvVar(name, defaultValue) {
  const value = process.env[name];
  if (value) {
    return value;
  }
  if (defaultValue) {
    return defaultValue;
  }
  console.error(`Environment variable "${name}" must be set`);
  return process.exit(1);
}

module.exports = {
  assertEnvVar,
};
