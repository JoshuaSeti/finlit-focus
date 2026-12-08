/**
 * Generates an indelible, human-readable Credential ID
 * e.g. "FL-2026-M10-A8F2"
 */
export function generateCredentialId(moduleSlug: string, userIdOrName: string, dateStr?: string): string {
  const cleanSlug = moduleSlug.replace(/^module-/, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const year = dateStr ? new/**
 * Generates an indelible, human-readable Credential ID
 * e.g. "FL-2026-M10-A8F2"
 */
export function generateCredentialId(moduleSlug: string, userIdOrName: string, dateStr?: string): string {
  const cleanSlug = moduleSlug.replace(/^module-/, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const year = dateStr ? new Date(dateStr).getFullYear() : new Date().getFullYear();
  
  // Deterministic 6-character alphanumeric code
  let hash = 0;
  const input = `${moduleSlug}:${userIdOrName}:${year}`;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) - hash) + input.charCodeAt(i);
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).toUpperCase().padStart(6, '0').slice(-6);
  return `FL-${year}-M${cleanSlug}-${hex}`;
}

/**
 * Builds the LinkedIn "Add to Profile" certification URL using "FinLit"
 */
export function getLinkedInCertUrl(params: {
  moduleTitle: string;
  credentialId: string;
  issueDate?: string;
}): string {
  const date = params.issueDate ? new Date(params.issueDate) : new Date();
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const certUrl = `https://finlit-zm.org/verify/${params.credentialId}`;

  const query = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: params.moduleTitle,
    organizationName: 'FinLit',
    issueYear: year.toString(),
    issueMonth: month.toString(),
    certUrl: certUrl,
    certId: params.credentialId,
  });

  return `https://www.linkedin.com/profile/add?${query.toString()}`;
}
 Date(dateStr).getFullYear() : new Date().getFullYear();
  
  // Create a 6-character alphanumeric deterministic hash
  let hash = 0;
  const input = `${moduleSlug}:${userIdOrName}:${year}`;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) - hash) + input.charCodeAt(i);
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).toUpperCase().padStart(6, '0').slice(-6);
  return `FL-${year}-M${cleanSlug}-${hex}`;
}

/**
 * Builds the official LinkedIn "Add to Profile" certification URL
 */
export function getLinkedInCertUrl(params: {
  moduleTitle: string;
  credentialId: string;
  issueDate?: string;
}): string {
  const date = params.issueDate ? new Date(params.issueDate) : new Date();
  const year = date.getFullYear();
  const month = date.getMonth() + 1; // 1-12
  const certUrl = `https://finlit-zm.org/verify/${params.credentialId}`;

  const query = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: params.moduleTitle,
    organizationName: 'FinLit Zambia',
    issueYear: year.toString(),
    issueMonth: month.toString(),
    certUrl: certUrl,
    certId: params.credentialId,
  });

  return `https://www.linkedin.com/profile/add?${query.toString()}`;
}
