/** @type {import('next').NextConfig} */
const nextConfig = {
  // pdfjs & transformers memuat worker/file internal + binary onnx; jangan dibundel ke chunk server.
  serverExternalPackages: ["pdfjs-dist", "@huggingface/transformers", "onnxruntime-node"],
};

export default nextConfig;
