// This file will be used to list all award images
export function getAwardImages() {
  const awardFileNames = [
    'IEEE Outstanding Branch Counselor and Branch Chapter Advisor Award 2022.webp',
    'IEEE R8 Medium Student Branch Chapter of the Year Award .webp',
    'IEEE Region 8 Large Student Branch Chapter of the Year 2021 Award.webp',
    'IEEE Tunisia Section Outstanding LARGE Student Branch Award 2021.webp',
    'IEEE Tunisia Section Women In Engineering Affinity Group Award 2021.webp',
    'IEEE WIE Student Branch Affinity Group of the Year Award.webp',
    'none.webp',
    'none1.webp',
    'R8 Large Student Branch Chapter of the Year Award 2022 .webp',
    'Region 8 SIGHT Student Branch of the Year 2022 Award.webp',
    'The Darrel Chong Student Activity Award Bronze 2022.webp',
    'The Most Inspiring IEEE Region 8 SIGHT DAY 2023 celebration.webp'
  ];
  
  const mappedFiles = awardFileNames.map((filename, index) => ({
    id: index,
    src: `/assets/awards/${filename}`,
    alt: filename.replace(/\.webp$/i, '')
  }));

  return mappedFiles;
}

// This function splits the award images into two separate arrays
export function getSplitAwardImages() {
  const allAwards = getAwardImages();
  const halfLength = Math.ceil(allAwards.length / 2);
  
  return {
    firstHalf: allAwards.slice(0, halfLength),
    secondHalf: allAwards.slice(halfLength)
  };
}