export interface Contact {
  email?: string;
  phone?: string;
  linkedin?: string;
  github?: string;
  website?: string;
  location?: string;
}

export interface Experience {
  company: string;
  position: string;
  location: string;
  dates: string;
  bullets: string[];
}

export interface Education {
  school: string;
  degree: string;
  major: string;
  location: string;
  dates: string;
  gpa?: string;
  additionalInfo?: string;
}

export interface Project {
  name: string;
  technologies: string;
  dates?: string;
  bullets: string[];
}

export interface Skills {
  [category: string]: string[];
}

export interface ParsedResume {
  name: string;
  contact: Contact;
  experiences: Experience[];
  education: Education[];
  projects: Project[];
  skills: Skills;
  interests?: string[];
  parsingFlags?: string[];
}

export type AppState =
  | { stage: 'INPUT' }
  | { stage: 'PARSING' }
  | { stage: 'CONFIRMING'; parsedResume: ParsedResume }
  | { stage: 'GENERATING' }
  | { stage: 'OUTPUT'; latexCode: string }
  | { stage: 'ERROR'; error: string; returnTo: 'INPUT' | 'CONFIRMING' };
