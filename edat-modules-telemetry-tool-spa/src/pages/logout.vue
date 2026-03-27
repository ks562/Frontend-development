<template>
  <div class="container">
    <div class="col-10 col-sm-8 col-xl-5 container">
      <div class="card">
        <div class="card-body">
          <h1>EDAT IMS</h1>
          <h3>You've been logged out of the app.</h3>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  mounted() {
    this.$auth.signout();
  },
};
</script>

<style>
.container {
  margin: auto;
}
</style>
