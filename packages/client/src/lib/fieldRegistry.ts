import type { SvgIconComponent } from '@mui/icons-material';
import AlternateEmail from '@mui/icons-material/AlternateEmail';
import ArrowDropDownCircle from '@mui/icons-material/ArrowDropDownCircle';
import CalendarMonth from '@mui/icons-material/CalendarMonth';
import CheckBox from '@mui/icons-material/CheckBox';
import Checklist from '@mui/icons-material/Checklist';
import EventAvailable from '@mui/icons-material/EventAvailable';
import FormatAlignLeft from '@mui/icons-material/FormatAlignLeft';
import HorizontalRule from '@mui/icons-material/HorizontalRule';
import Key from '@mui/icons-material/Key';
import LibraryAddCheck from '@mui/icons-material/LibraryAddCheck';
import Link from '@mui/icons-material/Link';
import Numbers from '@mui/icons-material/Numbers';
import Phone from '@mui/icons-material/Phone';
import RadioButtonChecked from '@mui/icons-material/RadioButtonChecked';
import Schedule from '@mui/icons-material/Schedule';
import ShortText from '@mui/icons-material/ShortText';
import Star from '@mui/icons-material/Star';
import Subject from '@mui/icons-material/Subject';
import Title from '@mui/icons-material/Title';
import ToggleOn from '@mui/icons-material/ToggleOn';
import Tune from '@mui/icons-material/Tune';
import UploadFile from '@mui/icons-material/UploadFile';
import type { FieldType, FormField } from '@formsmith/shared';

export type FieldCategory = 'Text' | 'Choice' | 'Date & time' | 'Advanced' | 'Layout';

export interface FieldMeta {
  type: FieldType;
  label: string;
  description: string;
  icon: SvgIconComponent;
  category: FieldCategory;
  /** Accent used for the palette tile and canvas badge. */
  color: string;
  defaults: () => Partial<FormField>;
}

const opts = (...labels: string[]) =>
  labels.map((label, i) => ({
    id: `opt${i + 1}_${Math.random().toString(36).slice(2, 7)}`,
    label,
    value: label.toLowerCase().replace(/\s+/g, '_'),
  }));

const TEXT = '#7C6CFF';
const CHOICE = '#22C55E';
const DATE = '#F59E0B';
const ADV = '#EC4899';
const LAYOUT = '#38BDF8';

export const FIELD_REGISTRY: Record<FieldType, FieldMeta> = {
  text: {
    type: 'text',
    label: 'Short text',
    description: 'Single line answer',
    icon: ShortText,
    category: 'Text',
    color: TEXT,
    defaults: () => ({ label: 'Short answer', placeholder: 'Type here…' }),
  },
  textarea: {
    type: 'textarea',
    label: 'Long text',
    description: 'Multi-line answer',
    icon: Subject,
    category: 'Text',
    color: TEXT,
    defaults: () => ({ label: 'Long answer', placeholder: 'Tell us more…', props: { rows: 4 } }),
  },
  email: {
    type: 'email',
    label: 'Email',
    description: 'Validated email address',
    icon: AlternateEmail,
    category: 'Text',
    color: TEXT,
    defaults: () => ({ label: 'Email', placeholder: 'you@example.com', width: 6 }),
  },
  number: {
    type: 'number',
    label: 'Number',
    description: 'Numeric value with limits',
    icon: Numbers,
    category: 'Text',
    color: TEXT,
    defaults: () => ({ label: 'Number', width: 6, props: { step: 1 } }),
  },
  phone: {
    type: 'phone',
    label: 'Phone',
    description: 'Phone number',
    icon: Phone,
    category: 'Text',
    color: TEXT,
    defaults: () => ({ label: 'Phone', placeholder: '+91 98765 43210', width: 6 }),
  },
  url: {
    type: 'url',
    label: 'Website',
    description: 'Validated URL',
    icon: Link,
    category: 'Text',
    color: TEXT,
    defaults: () => ({ label: 'Website', placeholder: 'https://', width: 6 }),
  },
  password: {
    type: 'password',
    label: 'Password',
    description: 'Masked input',
    icon: Key,
    category: 'Text',
    color: TEXT,
    defaults: () => ({ label: 'Password', width: 6, validation: { minLength: 8 } }),
  },
  select: {
    type: 'select',
    label: 'Dropdown',
    description: 'Pick one from a list',
    icon: ArrowDropDownCircle,
    category: 'Choice',
    color: CHOICE,
    defaults: () => ({ label: 'Choose an option', width: 6, options: opts('Option 1', 'Option 2', 'Option 3') }),
  },
  multiselect: {
    type: 'multiselect',
    label: 'Multi-select',
    description: 'Pick many from a list',
    icon: Checklist,
    category: 'Choice',
    color: CHOICE,
    defaults: () => ({ label: 'Select all that apply', options: opts('Option 1', 'Option 2', 'Option 3'), defaultValue: [] }),
  },
  radio: {
    type: 'radio',
    label: 'Single choice',
    description: 'Radio buttons',
    icon: RadioButtonChecked,
    category: 'Choice',
    color: CHOICE,
    defaults: () => ({ label: 'Pick one', options: opts('Yes', 'No'), props: { direction: 'horizontal' } }),
  },
  checkboxGroup: {
    type: 'checkboxGroup',
    label: 'Checkboxes',
    description: 'Multiple choice',
    icon: LibraryAddCheck,
    category: 'Choice',
    color: CHOICE,
    defaults: () => ({
      label: 'Pick any',
      options: opts('Option A', 'Option B', 'Option C'),
      props: { direction: 'vertical' },
      defaultValue: [],
    }),
  },
  checkbox: {
    type: 'checkbox',
    label: 'Checkbox',
    description: 'Single yes / no',
    icon: CheckBox,
    category: 'Choice',
    color: CHOICE,
    defaults: () => ({ label: 'I agree to the terms', defaultValue: false }),
  },
  switch: {
    type: 'switch',
    label: 'Switch',
    description: 'On / off toggle',
    icon: ToggleOn,
    category: 'Choice',
    color: CHOICE,
    defaults: () => ({ label: 'Subscribe to updates', defaultValue: false }),
  },
  date: {
    type: 'date',
    label: 'Date',
    description: 'Calendar date',
    icon: CalendarMonth,
    category: 'Date & time',
    color: DATE,
    defaults: () => ({ label: 'Date', width: 6 }),
  },
  time: {
    type: 'time',
    label: 'Time',
    description: 'Time of day',
    icon: Schedule,
    category: 'Date & time',
    color: DATE,
    defaults: () => ({ label: 'Time', width: 6 }),
  },
  datetime: {
    type: 'datetime',
    label: 'Date & time',
    description: 'Date with time',
    icon: EventAvailable,
    category: 'Date & time',
    color: DATE,
    defaults: () => ({ label: 'Date & time', width: 6 }),
  },
  slider: {
    type: 'slider',
    label: 'Slider',
    description: 'Pick a value in a range',
    icon: Tune,
    category: 'Advanced',
    color: ADV,
    defaults: () => ({ label: 'How likely are you to recommend us?', props: { sliderMin: 0, sliderMax: 10, step: 1 } }),
  },
  rating: {
    type: 'rating',
    label: 'Rating',
    description: 'Star rating',
    icon: Star,
    category: 'Advanced',
    color: ADV,
    defaults: () => ({ label: 'Rate your experience', props: { maxRating: 5 } }),
  },
  file: {
    type: 'file',
    label: 'File upload',
    description: 'Attach files',
    icon: UploadFile,
    category: 'Advanced',
    color: ADV,
    defaults: () => ({ label: 'Attachments', validation: { maxFileSizeMb: 10 }, props: { multipleFiles: false } }),
  },
  heading: {
    type: 'heading',
    label: 'Heading',
    description: 'Title text',
    icon: Title,
    category: 'Layout',
    color: LAYOUT,
    defaults: () => ({ label: 'Heading', props: { level: 'h5' } }),
  },
  paragraph: {
    type: 'paragraph',
    label: 'Paragraph',
    description: 'Descriptive text',
    icon: FormatAlignLeft,
    category: 'Layout',
    color: LAYOUT,
    defaults: () => ({ label: 'Paragraph', props: { content: 'Add some helpful context for the people filling this form.' } }),
  },
  divider: {
    type: 'divider',
    label: 'Divider',
    description: 'Visual separator',
    icon: HorizontalRule,
    category: 'Layout',
    color: LAYOUT,
    defaults: () => ({ label: 'Divider' }),
  },
};

export const FIELD_CATEGORIES: FieldCategory[] = ['Text', 'Choice', 'Date & time', 'Advanced', 'Layout'];

export const hasOptions = (type: FieldType) => type === 'select' || type === 'multiselect' || type === 'radio' || type === 'checkboxGroup';

export const isTextLike = (type: FieldType) =>
  type === 'text' || type === 'textarea' || type === 'email' || type === 'phone' || type === 'url' || type === 'password';
