import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { SocialPost } from "@/lib/socialPosts";

const KEY = ["socialPosts"];

export const useSocialPosts = (enabled: boolean) =>
  useQuery({
    queryKey: KEY,
    enabled,
    queryFn: async (): Promise<SocialPost[]> => {
      const { data, error } = await supabase.from("social_posts").select("*").order("position");
      if (error) throw error;
      return (data ?? []) as unknown as SocialPost[];
    },
  });

export const useSaveSocialPost = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<SocialPost> }) => {
      const { error } = await supabase.from("social_posts").update(patch as never).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
};

export const useAddSocialPost = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (post: Partial<SocialPost>) => {
      const { data, error } = await supabase.from("social_posts").insert(post as never).select("id").single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
};

export const useDeleteSocialPost = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("social_posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
};
