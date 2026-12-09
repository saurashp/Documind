import axios from "axios";
import FormData from "form-data";

const getInternalHeaders = (extraHeaders = {}) => {
  const internalKey = process.env.INTERNAL_API_KEY || "";
  return {
    ...extraHeaders,
    ...(internalKey ? { "x-internal-api-key": internalKey } : {}),
  };
};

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
    headers: getInternalHeaders(formData.getHeaders()),
    timeout: 60000,
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
  });

  return response.data;
};

export const queryPythonRAG = async ({
  question,
  orgId,
  userRole,
  chatHistory = [],
}) => {
  const pythonUrl = process.env.PYTHON_AI_URL || "http://localhost:8000";

  const response = await axios.post(
    `${pythonUrl}/query`,
    {
      question,
      orgId: String(orgId),
      userRole,
      chatHistory,
    },
    {
      headers: getInternalHeaders({ "Content-Type": "application/json" }),
      timeout: 30000,
    }
  );

  return response.data;
};
