import useSWR from 'swr';
import { api } from './api';

const fetcher = (url: string) => api.get(url).then(res => res.data.data);

export function useExperiences(query: string = '') {
  const { data, error, isLoading, mutate } = useSWR(`/experiences${query ? `?${query}` : ''}`, fetcher);
  return { experiences: data?.experiences || data, total: data?.pagination?.total, error, isLoading, mutate };
}

export function useCompanies() {
  const { data, error, isLoading, mutate } = useSWR('/companies', fetcher);
  return { companies: data?.companies || data, error, isLoading, mutate };
}

export function useCompany(slug: string) {
  const { data, error, isLoading } = useSWR(slug ? `/companies/${slug}` : null, fetcher);
  return { 
    company: data?.company, 
    experiences: data?.recentExperiences, 
    questions: data?.topQuestions, 
    error, 
    isLoading 
  };
}

export function useQuestions(query: string = '') {
  const { data, error, isLoading, mutate } = useSWR(`/questions${query ? `?${query}` : ''}`, fetcher);
  return { questions: data?.questions || data, total: data?.pagination?.total, error, isLoading, mutate };
}

export function useMe() {
  const { data, error, isLoading, mutate } = useSWR('/auth/me', fetcher);
  return { user: data?.user, error, isLoading, mutate };
}
