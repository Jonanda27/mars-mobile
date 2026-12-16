export interface ReactNativeUploadFile {
  uri: string;
  name: string;
  type: string;
}

export function appendFileToFormData(
  formData: FormData,
  fieldName: string,
  file: ReactNativeUploadFile
): void {
  formData.append(fieldName, file as unknown as Blob);
}
