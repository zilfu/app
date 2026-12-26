import { useState } from "react";
import { toast } from "sonner";
import { useSpace } from "@/shared/hooks/use-space";
import { $fetch } from "@/shared/lib/api";

/** Upload an image for an image block; resolves to the stored path and preview URL. */
export function useUploadBioBlockImage() {
  const { space } = useSpace();
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File): Promise<{ path: string; url: string } | null> => {
    setUploading(true);
    try {
      const formData = new FormData();

      formData.append("file", file);

      return await $fetch<{ path: string; url: string }>(`/spaces/${space?.id}/bio/image`, {
        method: "POST",
        body: formData,
      });
    } catch (e) {
      console.error("Failed to upload image", e);
      toast.error("Could not upload the image. Use a JPG, PNG or WebP up to 10 MB.");

      return null;
    } finally {
      setUploading(false);
    }
  };

  return { uploading, upload };
}
