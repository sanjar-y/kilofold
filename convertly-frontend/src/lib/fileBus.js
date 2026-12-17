// Passes files (and an optional preset) from one tool to the next without re-uploading.
let box = { files: [], preset: null };

export const handoff = (files, preset = null) => { box = { files: [...files], preset }; };

export const takeHandoff = () => {
  const b = box;
  box = { files: [], preset: null };
  return b;
};
