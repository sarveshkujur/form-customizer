import type SvgIcon from '@mui/material/SvgIcon';
import AssignmentInd from '@mui/icons-material/AssignmentInd';
import ConfirmationNumber from '@mui/icons-material/ConfirmationNumber';
import Mail from '@mui/icons-material/Mail';
import ThumbUpAlt from '@mui/icons-material/ThumbUpAlt';
import {
  createId,
  slugify,
  uniqueName,
  type Condition,
  type ConditionOperator,
  type FieldType,
  type FormField,
  type FormInput,
  type FormLayout,
} from '@formsmith/shared';
import { createField, createPage, createSection, defaultSettings } from './factory';

type IconType = typeof SvgIcon;

export interface Template {
  id: string;
  name: string;
  description: string;
  layout: FormLayout;
  icon: IconType;
  color: string;
  build: () => FormInput;
}

function builder() {
  const taken = new Set<string>();
  const field = (type: FieldType, label: string, over: Partial<FormField> = {}): FormField => {
    const f = createField(type, new Set());
    const name = uniqueName(over.name ?? slugify(label), taken);
    taken.add(name);
    return {
      ...f,
      label,
      ...over,
      name,
      validation: { ...f.validation, ...over.validation },
      props: { ...f.props, ...over.props },
    };
  };
  const options = (...labels: string[]) =>
    labels.map((label) => ({ id: createId(), label, value: label.toLowerCase().replace(/[^a-z0-9]+/g, '_') }));
  const when = (fieldId: string, operator: ConditionOperator, value?: string, action: Condition['action'] = 'show'): Condition => ({
    action,
    match: 'all',
    rules: [{ id: createId(), fieldId, operator, value }],
  });
  const section = (title: string, fields: FormField[], description = '') => ({ ...createSection(title, taken, fields), description });
  return { field, options, when, section };
}

export const TEMPLATES: Template[] = [
  {
    id: 'contact',
    name: 'Contact us',
    description: 'Single page with a two-column layout',
    layout: 'single',
    icon: Mail,
    color: '#7C6CFF',
    build: () => {
      const { field, options, section } = builder();
      return {
        title: 'Contact us',
        description: 'Have a question or a project in mind? Send us a note and we’ll reply within a day.',
        status: 'draft',
        settings: {
          ...defaultSettings('single'),
          submitLabel: 'Send message',
          successTitle: 'Message sent!',
          successMessage: 'Thanks for reaching out — we’ll get back to you shortly.',
        },
        pages: [
          createPage('Contact', [
            section('Your details', [
              field('text', 'Full name', { width: 6, placeholder: 'Jane Doe', validation: { required: true } }),
              field('email', 'Email', { width: 6, validation: { required: true } }),
              field('select', 'Topic', {
                width: 6,
                options: options('General question', 'Sales', 'Support', 'Partnership'),
                validation: { required: true },
              }),
              field('phone', 'Phone', { width: 6, helpText: 'Optional' }),
              field('textarea', 'Message', {
                placeholder: 'How can we help?',
                validation: { required: true, minLength: 10, maxLength: 2000 },
                props: { rows: 5 },
              }),
              field('checkbox', 'I agree to be contacted about my enquiry', { name: 'consent', validation: { required: true } }),
            ]),
          ]),
        ],
      };
    },
  },
  {
    id: 'job',
    name: 'Job application',
    description: 'Three steps, repeatable work history, conditional questions',
    layout: 'multistep',
    icon: AssignmentInd,
    color: '#22C55E',
    build: () => {
      const { field, options, when, section } = builder();
      const relocate = field('radio', 'Are you open to relocating?', { options: options('Yes', 'No'), validation: { required: true } });
      const hasExp = field('switch', 'I have previous work experience', { name: 'has_experience', defaultValue: true });
      const history = section('Work history', [
        field('text', 'Company', { width: 6, validation: { required: true } }),
        field('text', 'Job title', { width: 6, validation: { required: true } }),
        field('date', 'From', { width: 6 }),
        field('date', 'To', { width: 6, helpText: 'Leave empty if this is your current role' }),
      ]);
      history.repeat = { enabled: true, minItems: 1, maxItems: 5, addLabel: 'Add another role', itemLabel: 'Role' };
      history.condition = when(hasExp.id, 'equals', 'true');
      return {
        title: 'Senior Frontend Engineer — Application',
        description: 'Tell us about yourself. It takes about 5 minutes.',
        status: 'draft',
        settings: {
          ...defaultSettings('multistep'),
          submitLabel: 'Submit application',
          successTitle: 'Application received',
          successMessage: 'Our team reviews every application and will be in touch within a week.',
          theme: { ...defaultSettings().theme, primaryColor: '#16A34A' },
        },
        pages: [
          createPage('About you', [
            section('Personal information', [
              field('text', 'First name', { width: 6, validation: { required: true } }),
              field('text', 'Last name', { width: 6, validation: { required: true } }),
              field('email', 'Email', { width: 6, validation: { required: true } }),
              field('phone', 'Phone', { width: 6, validation: { required: true } }),
              field('url', 'LinkedIn or portfolio', { name: 'portfolio' }),
            ]),
          ]),
          createPage('Experience', [
            section('Skills', [
              field('number', 'Years of experience', { width: 6, validation: { required: true, min: 0, max: 50 } }),
              field('select', 'Primary stack', {
                width: 6,
                options: options('React', 'Vue', 'Angular', 'Svelte'),
                validation: { required: true },
              }),
              field('multiselect', 'Other skills', {
                options: options('TypeScript', 'Node.js', 'GraphQL', 'Testing', 'Design systems', 'Accessibility'),
                validation: { maxSelected: 4 },
                helpText: 'Pick up to 4',
              }),
              hasExp,
            ]),
            history,
          ]),
          createPage('Final details', [
            section('Almost done', [
              field('textarea', 'Why do you want to join us?', {
                name: 'motivation',
                validation: { required: true, minLength: 30 },
                props: { rows: 5 },
              }),
              field('file', 'Résumé', {
                name: 'resume',
                validation: { required: true, maxFileSizeMb: 5 },
                props: { accept: '.pdf,.doc,.docx' },
              }),
              field('date', 'Earliest start date', { width: 6, name: 'start_date' }),
              relocate,
              field('text', 'Preferred city', { width: 6, condition: when(relocate.id, 'equals', 'yes') }),
            ]),
          ]),
        ],
      };
    },
  },
  {
    id: 'event',
    name: 'Event registration',
    description: 'Sections with a repeatable guest list',
    layout: 'single',
    icon: ConfirmationNumber,
    color: '#F59E0B',
    build: () => {
      const { field, options, when, section } = builder();
      const bringing = field('switch', 'I’m bringing guests', { name: 'bringing_guests' });
      const veg = field('checkbox', 'Vegetarian meal', { name: 'vegetarian', width: 6 });
      const guests = section(
        'Guests',
        [
          field('text', 'Guest name', { width: 6, validation: { required: true } }),
          field('email', 'Guest email', { width: 6 }),
          veg,
          field('text', 'Allergies', { width: 6, condition: when(veg.id, 'isNotEmpty') }),
        ],
        'Up to 4 guests per registration.',
      );
      guests.repeat = { enabled: true, minItems: 1, maxItems: 4, addLabel: 'Add guest', itemLabel: 'Guest' };
      guests.condition = when(bringing.id, 'equals', 'true');
      return {
        title: 'DevFest 2026 — Registration',
        description: 'Join us for a day of talks, workshops and great coffee.',
        status: 'draft',
        settings: {
          ...defaultSettings('single'),
          submitLabel: 'Register',
          successTitle: 'You’re in! 🎉',
          successMessage: 'We’ve saved your spot. See you there.',
          theme: { ...defaultSettings().theme, primaryColor: '#EA580C', background: 'gradient' },
        },
        pages: [
          createPage('Registration', [
            section('Attendee', [
              field('text', 'Full name', { width: 6, validation: { required: true } }),
              field('email', 'Email', { width: 6, validation: { required: true } }),
              field('select', 'Ticket type', {
                width: 6,
                options: options('General', 'Student', 'Speaker'),
                validation: { required: true },
              }),
              field('select', 'T-shirt size', { width: 6, options: options('S', 'M', 'L', 'XL') }),
              field('checkboxGroup', 'Workshops', {
                options: options('React performance', 'Design systems', 'AI tooling'),
                props: { direction: 'horizontal' },
              }),
              bringing,
            ]),
            guests,
          ]),
        ],
      };
    },
  },
  {
    id: 'feedback',
    name: 'Customer feedback',
    description: 'Ratings with a follow-up for low scores',
    layout: 'multistep',
    icon: ThumbUpAlt,
    color: '#EC4899',
    build: () => {
      const { field, when, section } = builder();
      const rating = field('rating', 'How was your experience?', { validation: { required: true } });
      return {
        title: 'How did we do?',
        description: 'Two quick steps. Your feedback shapes what we build next.',
        status: 'draft',
        settings: {
          ...defaultSettings('multistep'),
          stepper: 'progress',
          submitLabel: 'Send feedback',
          theme: { ...defaultSettings().theme, primaryColor: '#DB2777' },
        },
        pages: [
          createPage('Rate us', [
            section('Your experience', [
              rating,
              field('textarea', 'What went wrong?', {
                name: 'issues',
                validation: { required: true },
                condition: when(rating.id, 'lessThan', '3'),
              }),
              field('slider', 'How likely are you to recommend us?', { name: 'nps', props: { sliderMin: 0, sliderMax: 10, step: 1 } }),
            ]),
          ]),
          createPage('Anything else?', [
            section('Final thoughts', [
              field('textarea', 'What should we improve?', { name: 'improve', props: { rows: 4 } }),
              field('email', 'Email (if you’d like a reply)', { name: 'email' }),
            ]),
          ]),
        ],
      };
    },
  },
];
