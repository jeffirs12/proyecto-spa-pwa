<script setup>
import { ref, onMounted } from 'vue';
import { apiService } from '../services/apiService';
import ItemForm from '../components/ItemForm.vue';
import ItemList from '../components/ItemList.vue';
import StatusBanner from '../components/StatusBanner.vue';

const items = ref([]);
const isLoading = ref(false);
const errorMessage = ref('');

const loadData = async () => {
  isLoading.value = true;
  errorMessage.value = '';
  try {
    const data = await apiService.getItems('/api/items');
    if (Array.isArray(data)) {
      items.value = data;
    }
  } catch (err) {
    errorMessage.value = err.message || 'Error de conexión con el servidor.';
  } finally {
    isLoading.value = false;
  }
};

const handleAddItem = async (newItem) => {
  isLoading.value = true;
  errorMessage.value = '';
  try {
    const created = await apiService.createItem('/api/items', {
      title: newItem.title,
      body: newItem.body
    });
    items.value.unshift(created);
  } catch (err) {
    errorMessage.value = err.message || 'No se pudo guardar el registro.';
  } finally {
    isLoading.value = false;
  }
};

const handleRemoveItem = async (id) => {
  errorMessage.value = '';
  try {
    await apiService.deleteItem(id, '/api/items');
    items.value = items.value.filter((item) => item.id !== id);
  } catch (err) {
    errorMessage.value = err.message || 'No se pudo eliminar el registro.';
  }
};

onMounted(loadData);
</script>

<template>
  <main class="home-view">
    <h2>Gestión de Registros</h2>
    <ItemForm :disabled="isLoading" @submitItem="handleAddItem" />
    <StatusBanner
      :loading="isLoading"
      :error="errorMessage"
      :isEmpty="!isLoading && !errorMessage && items.length === 0"
      @retry="loadData"
    />
    <ItemList
      v-if="!isLoading && !errorMessage && items.length > 0"
      :items="items"
      @remove="handleRemoveItem"
    />
  </main>
</template>

<style scoped>
.home-view {
  max-width: 800px;
  margin: 0 auto;
  padding: 1.5rem;
}
</style>