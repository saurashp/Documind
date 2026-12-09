import axios from "axios";
import FormData from "form-data";

export const sendPdfToPython = async ({
  fileBuffer,
  fileName,
  orgId,
  documentId,
  allowedRoles,
}) => {
  const formData = new FormData();

  formData.append("file", fileBuffer, {
    filename: fileName,
    contentType: "application/pdf",
  });
  formData.append("orgId", String(orgId));
  formData.append("documentId", String(documentId));
  formData.append("allowedRoles", JSON.stringify(allowedRoles));

  const pythonUrl = process.env.PYTHON_AI_URL || "http://localhost:8000";

  const response = await axios.post(`${pythonUrl}/ingest`, formData, {
    headers: formData.getHeaders(),
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
  });

  return response.data;
};
