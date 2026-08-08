import { useQuery } from '@tanstack/react-query';
import { tuitionService } from '@/services/tuition.service';

export const useTuition = () => {
  return useQuery({
    queryKey: ['tuition', 'me'],
    queryFn: () => tuitionService.getMyTuition(),
  });
};
