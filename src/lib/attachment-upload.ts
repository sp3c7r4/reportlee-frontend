/* @info - fetch has no upload progress, so the signed PUT uses XMLHttpRequest. The bytes go from
 * the browser to the bucket; the API never holds them. */
export function putWithProgress(
  url: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<{ ok: true } | { ok: false; message: string }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader(
      "Content-Type",
      file.type || "application/octet-stream",
    );
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () =>
      resolve(
        xhr.status >= 200 && xhr.status < 300
          ? { ok: true }
          : { ok: false, message: "The upload was refused. Try again." },
      );
    xhr.onerror = () =>
      resolve({
        ok: false,
        message: "The upload failed. Check your connection.",
      });
    xhr.send(file);
  });
}
