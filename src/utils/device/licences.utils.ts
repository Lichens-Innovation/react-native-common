export interface LicenceEntry {
  licenses: string;
  repository?: string;
  publisher?: string;
  email?: string;
  path?: string;
  licenseFile?: string;
}

export interface LicenceDetail {
  title: string;
  version: string;
  licenceType: string;
  repository: string;
  licenseUrl: string;
}

interface NameAndVersion {
  title: string;
  version: string;
}

const splitNameAndVersion = (id: string): NameAndVersion => {
  const separatorIndex = id.lastIndexOf('@');

  if (separatorIndex <= 0) {
    return { title: id, version: '' };
  }

  return { title: id.slice(0, separatorIndex), version: id.slice(separatorIndex + 1) };
};

export const parseLicenceData = (entries: Record<string, LicenceEntry>) => {
  const licences: LicenceDetail[] = [];

  for (const [id, licence] of Object.entries(entries)) {
    const { title, version } = splitNameAndVersion(id);

    licences.push({
      title,
      version,
      licenceType: licence.licenses,
      repository: licence.repository ?? '',
      licenseUrl: licence.licenseFile ?? '',
    });
  }

  return licences;
};
