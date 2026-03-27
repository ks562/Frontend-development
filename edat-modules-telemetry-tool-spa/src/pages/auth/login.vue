<template>
  <div class="loader-section">
    <div class="loader-div">
      <loader />
    </div>
  </div>
</template>

<script>
import { ImsLoader } from "@elilillyco/ims-shared-components";

export default {
  components: {
    loader: ImsLoader,
  },
  mounted() {
    this.$auth.login();
  },
};
</script>
