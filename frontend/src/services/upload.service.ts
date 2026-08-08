import httpClient from '@/lib/httpClient';

export const uploadService = {
  uploadImage: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    // Không set Content-Type thủ công — Axios sẽ tự set đúng với boundary cho multipart/form-data
    const response = await httpClient.post('/uploads/image', formData);
    return response.data.result;
  },
};
