<script lang="ts">
  let { titulo, mensagem }: { titulo: string; mensagem: string } = $props();
</script>

<h1>{titulo}</h1>
<p>{mensagem}</p>

<style>
  p {
    color: var(--texto-discreto);
  }
</style>
