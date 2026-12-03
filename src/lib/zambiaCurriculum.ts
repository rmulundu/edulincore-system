export type CurriculumType = 'OBC' | 'CBC';

export type EducationStage =
  | 'ece'
  | 'primary_obc'
  | 'lower_primary_cbc'
  | 'upper_primary_cbc'
  | 'secondary_obc'
  | 'cbc_olevel'
  | 'cbc_alevel';

export interface SubjectPresetItem {
  subjectName: string;
  shortName: string;
  curriculumType: 'OBC' | 'CBC' | 'BOTH';
  category: string;
  levelBand: string;
  notes?: string;
}

export interface CbcPathwayDefinition {
  id: string;
  name: string;
  targetSubjectCount: string;
  mathematicsType: 'Mathematics 1' | 'Mathematics 2';
  compulsorySubjects: Array<{ subjectName: string; shortName: string }>;
  electiveGroups: Array<{
    label: string;
    instruction: string;
    options: Array<{ subjectName: string; shortName: string }>;
  }>;
  notes?: string;
}

export interface ProvinceDistrictSeed {
  province: string;
  districts: string[];
}

/**
 * Official 10 Provinces of Zambia and their districts (administrators can also
 * persistently add newly gazetted/custom districts via /api/locations/districts).
 */
export const ZAMBIA_PROVINCES_AND_DISTRICTS: ProvinceDistrictSeed[] = [
  {
    province: 'Central',
    districts: [
      'Chibombo',
      'Chisamba',
      'Chitambo',
      'Kabwe',
      'Kapiri Mposhi',
      'Luano',
      'Mkushi',
      'Mumbwa',
      'Ngabwe',
      'Serenje',
      'Shibuyunji',
    ],
  },
  {
    province: 'Copperbelt',
    districts: [
      'Chililabombwe',
      'Chingola',
      'Kalulushi',
      'Kitwe',
      'Luanshya',
      'Lufwanyama',
      'Masaiti',
      'Mpongwe',
      'Mufulira',
      'Ndola',
    ],
  },
  {
    province: 'Eastern',
    districts: [
      'Chadiza',
      'Chama',
      'Chasefu',
      'Chipangali',
      'Chipata',
      'Kasenengwa',
      'Katete',
      'Lumezi',
      'Lundazi',
      'Lusangazi',
      'Mambwe',
      'Nyimba',
      'Petauke',
      'Sinda',
      'Vubwi',
    ],
  },
  {
    province: 'Luapula',
    districts: [
      'Chembe',
      'Chienge',
      'Chifunabuli',
      'Chipili',
      'Kawambwa',
      'Lunga',
      'Mansa',
      'Milenge',
      'Mwansabombwe',
      'Mwense',
      'Nchelenge',
      'Samfya',
    ],
  },
  {
    province: 'Lusaka',
    districts: ['Chilanga', 'Chirundu', 'Chongwe', 'Kafue', 'Luangwa', 'Lusaka', 'Rufunsa'],
  },
  {
    province: 'Muchinga',
    districts: [
      'Chinsali',
      'Isoka',
      'Kanchibiya',
      'Lavushimanda',
      'Mafinga',
      'Mpika',
      'Nakonde',
      'Shiwangandu',
    ],
  },
  {
    province: 'Northern',
    districts: [
      'Chilubi',
      'Kaputa',
      'Kasama',
      'Lunte',
      'Lupososhi',
      'Luwingu',
      'Mbala',
      'Mporokoso',
      'Mpulungu',
      'Mungwi',
      'Nsama',
      'Senga Hill',
    ],
  },
  {
    province: 'North-Western',
    districts: [
      'Chavuma',
      'Ikelenge',
      'Kabompo',
      'Kalumbila',
      'Kasempa',
      'Manyinga',
      'Mufumbwe',
      'Mushindamo',
      'Mwinilunga',
      'Solwezi',
      'Zambezi',
    ],
  },
  {
    province: 'Southern',
    districts: [
      'Chikankata',
      'Choma',
      'Gwembe',
      'Itezhi-Tezhi',
      'Kalomo',
      'Kazungula',
      'Livingstone',
      'Mazabuka',
      'Monze',
      'Namwala',
      'Pemba',
      'Siavonga',
      'Sinazongwe',
      'Zimba',
    ],
  },
  {
    province: 'Western',
    districts: [
      'Kalabo',
      'Kaoma',
      'Limulunga',
      'Luampa',
      'Lukulu',
      'Mitete',
      'Mongu',
      'Mulobezi',
      'Mwandi',
      'Nalolo',
      'Nkeyema',
      'Senanga',
      'Sesheke',
      'Shangombo',
      'Sikongo',
      'Sioma',
    ],
  },
];

export const ZAMBIA_PROVINCE_NAMES: string[] = ZAMBIA_PROVINCES_AND_DISTRICTS.map((p) => p.province);

/**
 * Primary OBC (Grades 1–7, phasing out in 2028) — Div 1 to Div 4 & Fail grading.
 */
export const PRIMARY_OBC_GRADES = [
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
];

export const PRIMARY_OBC_SUBJECTS: SubjectPresetItem[] = [
  {
    subjectName: 'Mathematics',
    shortName: 'MATH',
    curriculumType: 'OBC',
    category: 'Core',
    levelBand: 'primary_obc',
  },
  {
    subjectName: 'English',
    shortName: 'ENG',
    curriculumType: 'OBC',
    category: 'Core',
    levelBand: 'primary_obc',
  },
  {
    subjectName: 'Zambian Language',
    shortName: 'ZLANG',
    curriculumType: 'OBC',
    category: 'Core',
    levelBand: 'primary_obc',
    notes: 'Bemba, Nyanja, Lozi, Tonga, Luvale, Lunda, or Kaonde',
  },
  {
    subjectName: 'Integrated Science',
    shortName: 'ISCI',
    curriculumType: 'OBC',
    category: 'Core',
    levelBand: 'primary_obc',
  },
  {
    subjectName: 'Social Studies',
    shortName: 'SST',
    curriculumType: 'OBC',
    category: 'Core',
    levelBand: 'primary_obc',
  },
  {
    subjectName: 'Creative and Technology Studies',
    shortName: 'CTS',
    curriculumType: 'OBC',
    category: 'Core',
    levelBand: 'primary_obc',
  },
  {
    subjectName: 'Special Paper 1',
    shortName: 'SP1',
    curriculumType: 'OBC',
    category: 'ECZ Assessment',
    levelBand: 'primary_obc',
  },
  {
    subjectName: 'Special Paper 2',
    shortName: 'SP2',
    curriculumType: 'OBC',
    category: 'ECZ Assessment',
    levelBand: 'primary_obc',
  },
];

/**
 * Primary CBC — Lower Primary (Grades 1–3) & Upper Primary (Grades 4–6).
 */
export const LOWER_PRIMARY_CBC_GRADES = ['Grade 1', 'Grade 2', 'Grade 3'];
export const UPPER_PRIMARY_CBC_GRADES = ['Grade 4', 'Grade 5', 'Grade 6'];

export const LOWER_PRIMARY_CBC_SUBJECTS: SubjectPresetItem[] = [
  {
    subjectName: 'Literacy and Language',
    shortName: 'LIT',
    curriculumType: 'CBC',
    category: 'Learning Area',
    levelBand: 'lower_primary_cbc',
    notes: 'Includes English and a familiar Zambian language',
  },
  {
    subjectName: 'Mathematics and Science',
    shortName: 'MSCI',
    curriculumType: 'CBC',
    category: 'Learning Area',
    levelBand: 'lower_primary_cbc',
  },
  {
    subjectName: 'Creative and Technology Studies (CTS)',
    shortName: 'CTS',
    curriculumType: 'CBC',
    category: 'Learning Area',
    levelBand: 'lower_primary_cbc',
  },
];

export const UPPER_PRIMARY_CBC_SUBJECTS: SubjectPresetItem[] = [
  {
    subjectName: 'English Language',
    shortName: 'ENG',
    curriculumType: 'CBC',
    category: 'Learning Area',
    levelBand: 'upper_primary_cbc',
    notes: 'Or Sign Language for hearing-impaired learners',
  },
  {
    subjectName: 'Zambian Language',
    shortName: 'ZLANG',
    curriculumType: 'CBC',
    category: 'Learning Area',
    levelBand: 'upper_primary_cbc',
  },
  {
    subjectName: 'Mathematics',
    shortName: 'MATH',
    curriculumType: 'CBC',
    category: 'Learning Area',
    levelBand: 'upper_primary_cbc',
  },
  {
    subjectName: 'Science',
    shortName: 'SCI',
    curriculumType: 'CBC',
    category: 'Learning Area',
    levelBand: 'upper_primary_cbc',
  },
  {
    subjectName: 'Social Studies',
    shortName: 'SST',
    curriculumType: 'CBC',
    category: 'Learning Area',
    levelBand: 'upper_primary_cbc',
  },
  {
    subjectName: 'Technology Studies',
    shortName: 'TECH',
    curriculumType: 'CBC',
    category: 'Learning Area',
    levelBand: 'upper_primary_cbc',
  },
  {
    subjectName: 'Expressive Arts',
    shortName: 'EA',
    curriculumType: 'CBC',
    category: 'Learning Area',
    levelBand: 'upper_primary_cbc',
  },
  {
    subjectName: 'Home Economics',
    shortName: 'HE',
    curriculumType: 'CBC',
    category: 'Learning Area',
    levelBand: 'upper_primary_cbc',
  },
];

/**
 * Secondary OBC (Grades 10–12, plus Grade 8–9 transitional classes; phasing out in 2028) — Grading 1 to 9.
 */
export const SECONDARY_OBC_GRADES = ['Grade 10', 'Grade 11', 'Grade 12'];

export const SECONDARY_OBC_SUBJECTS: SubjectPresetItem[] = [
  // Core Subjects
  {
    subjectName: 'Mathematics',
    shortName: 'MATH',
    curriculumType: 'OBC',
    category: 'Core',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'English',
    shortName: 'ENG',
    curriculumType: 'OBC',
    category: 'Core',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Civic Education',
    shortName: 'CIV',
    curriculumType: 'OBC',
    category: 'Core',
    levelBand: 'secondary_obc',
  },
  // Sciences (Sankhani / Elective Sciences)
  {
    subjectName: 'Biology',
    shortName: 'BIO',
    curriculumType: 'OBC',
    category: 'Sciences',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Chemistry',
    shortName: 'CHEM',
    curriculumType: 'OBC',
    category: 'Sciences',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Physics',
    shortName: 'PHY',
    curriculumType: 'OBC',
    category: 'Sciences',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Agricultural Science',
    shortName: 'AGRIC',
    curriculumType: 'OBC',
    category: 'Sciences',
    levelBand: 'secondary_obc',
  },
  // Humanities & Others (Sankhani)
  {
    subjectName: 'History',
    shortName: 'HIST',
    curriculumType: 'OBC',
    category: 'Humanities & Others',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Geography',
    shortName: 'GEO',
    curriculumType: 'OBC',
    category: 'Humanities & Others',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Religious Education',
    shortName: 'RE',
    curriculumType: 'OBC',
    category: 'Humanities & Others',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Business Studies',
    shortName: 'BS',
    curriculumType: 'OBC',
    category: 'Humanities & Others',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Commerce',
    shortName: 'COM',
    curriculumType: 'OBC',
    category: 'Humanities & Others',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Accounts',
    shortName: 'ACC',
    curriculumType: 'OBC',
    category: 'Humanities & Others',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Literature in English',
    shortName: 'LIT-E',
    curriculumType: 'OBC',
    category: 'Humanities & Others',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Zambian Language',
    shortName: 'ZLANG',
    curriculumType: 'OBC',
    category: 'Humanities & Others',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Computer Studies',
    shortName: 'COMP',
    curriculumType: 'OBC',
    category: 'Humanities & Others',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Design and Technology',
    shortName: 'DT',
    curriculumType: 'OBC',
    category: 'Humanities & Others',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Home Economics',
    shortName: 'HE',
    curriculumType: 'OBC',
    category: 'Humanities & Others',
    levelBand: 'secondary_obc',
  },
  {
    subjectName: 'Art and Design',
    shortName: 'ART',
    curriculumType: 'OBC',
    category: 'Humanities & Others',
    levelBand: 'secondary_obc',
  },
];

/**
 * Secondary CBC — Form 1–4 (Ordinary Level) & Form 5–6 (A-Level)
 * Official 8 CBC Career Pathways and Mathematics 1 / Mathematics 2 combinations.
 */
export const SECONDARY_CBC_OLEVEL_GRADES = ['Form 1', 'Form 2', 'Form 3', 'Form 4'];
export const SECONDARY_CBC_ALEVEL_GRADES = ['Form 5', 'Form 6'];

export const CBC_CAREER_PATHWAYS: CbcPathwayDefinition[] = [
  {
    id: 'natural_sciences',
    name: 'Natural Sciences',
    targetSubjectCount: '7 Subjects',
    mathematicsType: 'Mathematics 2',
    compulsorySubjects: [
      { subjectName: 'English Language', shortName: 'ENG' },
      { subjectName: 'Mathematics 2', shortName: 'MATH2' },
      { subjectName: 'Civic Education', shortName: 'CIV' },
      { subjectName: 'Biology', shortName: 'BIO' },
      { subjectName: 'Chemistry', shortName: 'CHEM' },
      { subjectName: 'Physics', shortName: 'PHY' },
      { subjectName: 'ICT', shortName: 'ICT' },
    ],
    electiveGroups: [],
  },
  {
    id: 'agricultural_science',
    name: 'Agricultural Science',
    targetSubjectCount: '8 Subjects',
    mathematicsType: 'Mathematics 1',
    compulsorySubjects: [
      { subjectName: 'English Language', shortName: 'ENG' },
      { subjectName: 'Mathematics 1', shortName: 'MATH1' },
      { subjectName: 'Civic Education', shortName: 'CIV' },
      { subjectName: 'Agricultural Science', shortName: 'AGRIC' },
      { subjectName: 'Biology', shortName: 'BIO' },
      { subjectName: 'Chemistry', shortName: 'CHEM' },
      { subjectName: 'Physics', shortName: 'PHY' },
      { subjectName: 'ICT', shortName: 'ICT' },
    ],
    electiveGroups: [],
  },
  {
    id: 'stem_technology',
    name: 'STEM – Career Pathways – Technology',
    targetSubjectCount: '6/7 Subjects',
    mathematicsType: 'Mathematics 2',
    compulsorySubjects: [
      { subjectName: 'English Language', shortName: 'ENG' },
      { subjectName: 'Mathematics 2', shortName: 'MATH2' },
      { subjectName: 'Civic Education', shortName: 'CIV' },
      { subjectName: 'Chemistry', shortName: 'CHEM' },
      { subjectName: 'Physics', shortName: 'PHY' },
      { subjectName: 'ICT', shortName: 'ICT' },
    ],
    electiveGroups: [
      {
        label: 'Technology Core Track',
        instruction:
          'Select Computer Science 1, Computer Science 2, or Design and Technology (*Computer Science 1/2 students also take ICT)',
        options: [
          { subjectName: 'Computer Science 1', shortName: 'CS1' },
          { subjectName: 'Computer Science 2', shortName: 'CS2' },
          { subjectName: 'Design and Technology', shortName: 'DT' },
        ],
      },
    ],
    notes: 'Those taking Computer Science 1 or 2 also take ICT.',
  },
  {
    id: 'home_economics_hospitality_tourism',
    name: 'Home Economics & Hospitality & Tourism',
    targetSubjectCount: '8 Subjects',
    mathematicsType: 'Mathematics 1',
    compulsorySubjects: [
      { subjectName: 'English Language', shortName: 'ENG' },
      { subjectName: 'Mathematics 1', shortName: 'MATH1' },
      { subjectName: 'Civic Education', shortName: 'CIV' },
      { subjectName: 'Biology', shortName: 'BIO' },
      { subjectName: 'ICT', shortName: 'ICT' },
    ],
    electiveGroups: [
      {
        label: 'Science Option',
        instruction: 'Choose Chemistry OR Physics (*Chemistry is optional if taking Physics and Tourism)',
        options: [
          { subjectName: 'Chemistry', shortName: 'CHEM' },
          { subjectName: 'Physics', shortName: 'PHY' },
        ],
      },
      {
        label: 'Pathway Specialization',
        instruction: 'Choose one subject from the specializations below',
        options: [
          { subjectName: 'Art and Design', shortName: 'ART' },
          { subjectName: 'Geography', shortName: 'GEO' },
          { subjectName: 'History', shortName: 'HIST' },
          { subjectName: 'Religious Education', shortName: 'RE' },
          { subjectName: 'Hospitality', shortName: 'HOSP' },
          { subjectName: 'Travel and Tourism', shortName: 'TOUR' },
        ],
      },
    ],
    notes: 'Chemistry is optional if taking Physics and Travel & Tourism.',
  },
  {
    id: 'social_sciences',
    name: 'Social Sciences Career Pathway',
    targetSubjectCount: '8 Subjects',
    mathematicsType: 'Mathematics 1',
    compulsorySubjects: [
      { subjectName: 'English Language', shortName: 'ENG' },
      { subjectName: 'Mathematics 1', shortName: 'MATH1' },
      { subjectName: 'Civic Education', shortName: 'CIV' },
      { subjectName: 'ICT', shortName: 'ICT' },
    ],
    electiveGroups: [
      {
        label: 'Humanities & Languages Combination',
        instruction:
          'Choose History & Religious Education, Literature in English, or Zambian Languages & Literature in Zambian Languages',
        options: [
          { subjectName: 'History', shortName: 'HIST' },
          { subjectName: 'Religious Education', shortName: 'RE' },
          { subjectName: 'Literature in English', shortName: 'LIT-E' },
          { subjectName: 'Zambian Language', shortName: 'ZLANG' },
          { subjectName: 'Literature in Zambian Languages', shortName: 'LIT-Z' },
        ],
      },
      {
        label: 'Language / Science Elective',
        instruction: 'Choose Foreign Language OR Biology OR Chemistry OR Physics',
        options: [
          { subjectName: 'Foreign Language', shortName: 'FLANG' },
          { subjectName: 'Biology', shortName: 'BIO' },
          { subjectName: 'Chemistry', shortName: 'CHEM' },
          { subjectName: 'Physics', shortName: 'PHY' },
        ],
      },
    ],
  },
  {
    id: 'business_finance',
    name: 'Business & Finance',
    targetSubjectCount: '7 Subjects',
    mathematicsType: 'Mathematics 1',
    compulsorySubjects: [
      { subjectName: 'English Language', shortName: 'ENG' },
      { subjectName: 'Mathematics 1', shortName: 'MATH1' },
      { subjectName: 'Civic Education', shortName: 'CIV' },
      { subjectName: 'Principles of Accounts', shortName: 'POA' },
      { subjectName: 'Commerce', shortName: 'COM' },
      { subjectName: 'ICT', shortName: 'ICT' },
    ],
    electiveGroups: [
      {
        label: 'Humanities Elective',
        instruction: 'Choose one: Art and Design OR Geography OR History OR Religious Education',
        options: [
          { subjectName: 'Art and Design', shortName: 'ART' },
          { subjectName: 'Geography', shortName: 'GEO' },
          { subjectName: 'History', shortName: 'HIST' },
          { subjectName: 'Religious Education', shortName: 'RE' },
        ],
      },
      {
        label: 'Physical Science Elective',
        instruction: 'Choose one: Chemistry OR Physics',
        options: [
          { subjectName: 'Chemistry', shortName: 'CHEM' },
          { subjectName: 'Physics', shortName: 'PHY' },
        ],
      },
    ],
  },
  {
    id: 'performing_creative_arts',
    name: 'Performing & Creative Arts',
    targetSubjectCount: '8 Subjects',
    mathematicsType: 'Mathematics 1',
    compulsorySubjects: [
      { subjectName: 'English Language', shortName: 'ENG' },
      { subjectName: 'Mathematics 1', shortName: 'MATH1' },
      { subjectName: 'Civic Education', shortName: 'CIV' },
      { subjectName: 'Zambian Language', shortName: 'ZLANG' },
      { subjectName: 'Biology', shortName: 'BIO' },
      { subjectName: 'ICT', shortName: 'ICT' },
    ],
    electiveGroups: [
      {
        label: 'Arts / Science Elective',
        instruction:
          'Choose one: Art and Design OR Geography OR History OR Religious Education OR Chemistry OR Physics',
        options: [
          { subjectName: 'Art and Design', shortName: 'ART' },
          { subjectName: 'Geography', shortName: 'GEO' },
          { subjectName: 'History', shortName: 'HIST' },
          { subjectName: 'Religious Education', shortName: 'RE' },
          { subjectName: 'Chemistry', shortName: 'CHEM' },
          { subjectName: 'Physics', shortName: 'PHY' },
        ],
      },
      {
        label: 'Literature Choice',
        instruction: 'Choose Literature in English OR Literature in Zambian Languages',
        options: [
          { subjectName: 'Literature in English', shortName: 'LIT-E' },
          { subjectName: 'Literature in Zambian Languages', shortName: 'LIT-Z' },
        ],
      },
    ],
  },
  {
    id: 'physical_education_sports',
    name: 'Physical Education & Sports',
    targetSubjectCount: '7 Subjects',
    mathematicsType: 'Mathematics 1',
    compulsorySubjects: [
      { subjectName: 'English Language', shortName: 'ENG' },
      { subjectName: 'Mathematics 1', shortName: 'MATH1' },
      { subjectName: 'Civic Education', shortName: 'CIV' },
      { subjectName: 'Biology', shortName: 'BIO' },
      { subjectName: 'Physical Education', shortName: 'PE' },
    ],
    electiveGroups: [
      {
        label: 'Elective Subject',
        instruction:
          'Choose one: Geography OR History OR Religious Education OR Chemistry OR Physics',
        options: [
          { subjectName: 'Geography', shortName: 'GEO' },
          { subjectName: 'History', shortName: 'HIST' },
          { subjectName: 'Religious Education', shortName: 'RE' },
          { subjectName: 'Chemistry', shortName: 'CHEM' },
          { subjectName: 'Physics', shortName: 'PHY' },
        ],
      },
    ],
  },
];

export const SECONDARY_CBC_ALL_SUBJECTS: SubjectPresetItem[] = (() => {
  const seen = new Map<string, SubjectPresetItem>();
  const addSub = (subjectName: string, shortName: string, category: string) => {
    const key = subjectName.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, {
        subjectName,
        shortName,
        curriculumType: 'CBC',
        category,
        levelBand: 'secondary_cbc',
      });
    }
  };
  for (const p of CBC_CAREER_PATHWAYS) {
    for (const s of p.compulsorySubjects) {
      addSub(s.subjectName, s.shortName, p.name);
    }
    for (const g of p.electiveGroups) {
      for (const s of g.options) {
        addSub(s.subjectName, s.shortName, 'Pathway Elective');
      }
    }
  }
  return Array.from(seen.values());
})();

export function getDistrictsForProvince(province: string): string[] {
  const match = ZAMBIA_PROVINCES_AND_DISTRICTS.find(
    (p) => p.province.toLowerCase() === province.trim().toLowerCase()
  );
  return match ? [...match.districts] : [];
}

export function inferDefaultCurriculumForGrade(gradeLevel: string): CurriculumType {
  const norm = gradeLevel.trim().toLowerCase();
  if (/^grade\s*(7|8|9|10|11|12)\b/i.test(norm)) return 'OBC';
  return 'CBC';
}

export function inferEducationStage(
  gradeLevel: string,
  curriculumType: CurriculumType = 'CBC'
): EducationStage {
  const norm = gradeLevel.trim().toLowerCase();
  if (norm.includes('ece') || norm.includes('nursery') || norm.includes('reception')) {
    return 'ece';
  }
  const formMatch = norm.match(/\bform\s*(\d+)\b/i);
  if (formMatch) {
    const n = Number(formMatch[1]);
    return n >= 5 ? 'cbc_alevel' : 'cbc_olevel';
  }
  const gradeMatch = norm.match(/\bgrade\s*(\d+)\b/i);
  if (gradeMatch) {
    const n = Number(gradeMatch[1]);
    if (n >= 8) return 'secondary_obc';
    if (n === 7) return 'primary_obc';
    if (curriculumType === 'OBC') return 'primary_obc';
    return n >= 4 ? 'upper_primary_cbc' : 'lower_primary_cbc';
  }
  return curriculumType === 'OBC' ? 'secondary_obc' : 'cbc_olevel';
}

export function formatEducationStageLabel(stage: EducationStage | string | null | undefined): string {
  switch (stage) {
    case 'ece':
      return 'Early Childhood Education (ECE)';
    case 'primary_obc':
      return 'Primary OBC (Grades 1–7, phasing out 2028)';
    case 'lower_primary_cbc':
      return 'CBC Lower Primary (Grades 1–3)';
    case 'upper_primary_cbc':
      return 'CBC Upper Primary (Grades 4–6)';
    case 'secondary_obc':
      return 'Secondary OBC (Grades 10–12, phasing out 2028)';
    case 'cbc_olevel':
      return 'CBC Secondary Ordinary Level (Forms 1–4)';
    case 'cbc_alevel':
      return 'CBC Secondary A-Level (Forms 5–6)';
    default:
      return 'Zambian National Curriculum';
  }
}

export interface CurriculumPresetPack {
  id:
    | 'primary_obc'
    | 'lower_primary_cbc'
    | 'upper_primary_cbc'
    | 'secondary_obc'
    | 'secondary_cbc_olevel'
    | 'secondary_cbc_alevel';
  label: string;
  curriculumType: CurriculumType;
  stage: EducationStage;
  grades: string[];
  subjects: SubjectPresetItem[];
  description: string;
}

export const CURRICULUM_PRESET_PACKS: CurriculumPresetPack[] = [
  {
    id: 'primary_obc',
    label: 'Primary OBC (Grades 1–7)',
    curriculumType: 'OBC',
    stage: 'primary_obc',
    grades: PRIMARY_OBC_GRADES,
    subjects: PRIMARY_OBC_SUBJECTS,
    description:
      'Div 1 to Div 4 & Fail grading; 8 subjects including Special Paper 1 & 2 (phasing out 2028).',
  },
  {
    id: 'lower_primary_cbc',
    label: 'CBC Lower Primary (Grades 1–3)',
    curriculumType: 'CBC',
    stage: 'lower_primary_cbc',
    grades: LOWER_PRIMARY_CBC_GRADES,
    subjects: LOWER_PRIMARY_CBC_SUBJECTS,
    description:
      '3 integrated CBC learning areas: Literacy & Language, Mathematics & Science, and CTS.',
  },
  {
    id: 'upper_primary_cbc',
    label: 'CBC Upper Primary (Grades 4–6)',
    curriculumType: 'CBC',
    stage: 'upper_primary_cbc',
    grades: UPPER_PRIMARY_CBC_GRADES,
    subjects: UPPER_PRIMARY_CBC_SUBJECTS,
    description:
      '8 CBC learning areas (learners typically take up to 7): English/Sign Language, Zambian Language, Math, Science, Social Studies, Tech Studies, Expressive Arts, Home Economics.',
  },
  {
    id: 'secondary_obc',
    label: 'Secondary OBC (Grades 10–12)',
    curriculumType: 'OBC',
    stage: 'secondary_obc',
    grades: SECONDARY_OBC_GRADES,
    subjects: SECONDARY_OBC_SUBJECTS,
    description:
      '1 to 9 ECZ grading scale; 19 subjects across Core, Sciences, and Humanities & Others (phasing out 2028).',
  },
  {
    id: 'secondary_cbc_olevel',
    label: 'CBC Secondary O-Level (Forms 1–4)',
    curriculumType: 'CBC',
    stage: 'cbc_olevel',
    grades: SECONDARY_CBC_OLEVEL_GRADES,
    subjects: SECONDARY_CBC_ALL_SUBJECTS,
    description:
      'Ordinary Level Forms 1–4 across all 8 CBC Career Pathways with Mathematics 1 & Mathematics 2.',
  },
  {
    id: 'secondary_cbc_alevel',
    label: 'CBC Secondary A-Level (Forms 5–6)',
    curriculumType: 'CBC',
    stage: 'cbc_alevel',
    grades: SECONDARY_CBC_ALEVEL_GRADES,
    subjects: SECONDARY_CBC_ALL_SUBJECTS,
    description:
      'Advanced Level Forms 5–6 across CBC Career Pathways with specialized Mathematics 1 / Mathematics 2 tracks.',
  },
];
