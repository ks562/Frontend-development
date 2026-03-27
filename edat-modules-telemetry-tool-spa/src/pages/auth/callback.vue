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
    const processLogin = () => {
      // Actions you want to perform when the user is successfully authenticated.
      this.$router.push("/");
    };
    this.$auth.handlePromiseRedirectCallback(processLogin);
  },
};
</script>
