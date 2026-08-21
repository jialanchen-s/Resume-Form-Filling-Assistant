import { useState, type Dispatch, type SetStateAction } from 'react';
import {
  PERSONAL_FIELDS,
  createCustomField,
  createEducationEntry,
  createExperienceEntry,
  createProjectEntry,
  type CustomField,
  type EducationEntry,
  type ExperienceEntry,
  type ProjectEntry,
  type ResumeFieldKey,
  type ResumeProfile,
} from '../../lib/resume';

interface EditorProps {
  profile: ResumeProfile;
  setProfile: Dispatch<SetStateAction<ResumeProfile>>;
  isSaving: boolean;
  onSave: () => void;
}

interface EntryField<Key extends string> {
  key: Key;
  label: string;
  placeholder: string;
  multiline?: boolean;
  inputType?: 'text' | 'url';
}

type EducationKey = Exclude<keyof EducationEntry, 'id'>;
type ExperienceKey = Exclude<keyof ExperienceEntry, 'id'>;
type ProjectKey = Exclude<keyof ProjectEntry, 'id'>;

const EDUCATION_FIELDS: EntryField<EducationKey>[] = [
  { key: 'level', label: '教育层次', placeholder: '本科 / 硕士 / 博士' },
  { key: 'school', label: '学校', placeholder: '学校名称' },
  { key: 'college', label: '学院/院系', placeholder: '计算机学院' },
  { key: 'major', label: '专业', placeholder: '计算机科学与技术' },
  { key: 'degree', label: '学位', placeholder: '工学学士 / 工学硕士' },
  { key: 'startDate', label: '开始时间', placeholder: '2020-09' },
  { key: 'endDate', label: '结束/毕业时间', placeholder: '2024-06' },
  { key: 'gpa', label: 'GPA/平均成绩', placeholder: '3.7/4.0 或 88.5' },
  { key: 'gradeRanking', label: '成绩排名', placeholder: '5/120 或 前 10%' },
];

const EXPERIENCE_FIELDS: EntryField<ExperienceKey>[] = [
  { key: 'company', label: '公司/单位', placeholder: '公司名称' },
  { key: 'department', label: '部门', placeholder: '研发部' },
  { key: 'jobTitle', label: '职位', placeholder: '软件工程师' },
  { key: 'location', label: '地点', placeholder: '上海' },
  { key: 'startDate', label: '开始时间', placeholder: '2023-07' },
  { key: 'endDate', label: '结束时间', placeholder: '2025-06 / 至今' },
  { key: 'description', label: '工作内容', placeholder: '职责、成果与量化结果', multiline: true },
];

const PROJECT_FIELDS: EntryField<ProjectKey>[] = [
  { key: 'name', label: '项目名称', placeholder: '项目名称' },
  { key: 'role', label: '项目角色', placeholder: '核心开发 / 项目负责人' },
  { key: 'startDate', label: '开始时间', placeholder: '2023-01' },
  { key: 'endDate', label: '结束时间', placeholder: '2023-06' },
  { key: 'technologies', label: '技术栈', placeholder: 'React, TypeScript' },
  { key: 'link', label: '项目链接', placeholder: 'https://...', inputType: 'url' },
  { key: 'description', label: '项目描述', placeholder: '背景、职责、方案与成果', multiline: true },
];

function EntryInput<Key extends string>({
  field,
  value,
  onChange,
}: {
  field: EntryField<Key>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className={field.multiline ? 'form-field form-field--wide' : 'form-field'}>
      <span>{field.label}</span>
      {field.multiline ? (
        <textarea rows={3} value={value} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input type={field.inputType ?? 'text'} value={value} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  );
}

function EmptyHistory({ text }: { text: string }) {
  return <p className="empty-history">{text}</p>;
}

export default function ProfileEditor({ profile, setProfile, isSaving, onSave }: EditorProps) {
  function updatePersonal(key: ResumeFieldKey, value: string) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  function updateEducation(id: string, key: EducationKey, value: string) {
    setProfile((current) => ({
      ...current,
      educationHistory: current.educationHistory.map((entry) => entry.id === id ? { ...entry, [key]: value } : entry),
    }));
  }

  function updateExperience(history: 'internshipHistory' | 'workHistory', id: string, key: ExperienceKey, value: string) {
    setProfile((current) => ({
      ...current,
      [history]: current[history].map((entry) => entry.id === id ? { ...entry, [key]: value } : entry),
    }));
  }

  function updateProject(id: string, key: ProjectKey, value: string) {
    setProfile((current) => ({
      ...current,
      projectHistory: current.projectHistory.map((entry) => entry.id === id ? { ...entry, [key]: value } : entry),
    }));
  }

  function removeEntry(history: 'educationHistory' | 'internshipHistory' | 'workHistory' | 'projectHistory', id: string) {
    setProfile((current) => ({ ...current, [history]: current[history].filter((entry) => entry.id !== id) }));
  }

  return (
    <section className="profile-panel" aria-labelledby="profile-title">
      <div className="section-heading">
        <div>
          <h2 id="profile-title">我的资料</h2>
          <p>所有条目均可编辑；修改后请点击保存资料。</p>
        </div>
        <button type="button" onClick={onSave} disabled={isSaving}>
          {isSaving ? '保存中…' : '保存资料'}
        </button>
      </div>

      <div className="privacy-warning" role="note">
        <strong>敏感信息提示</strong>
        <span>身份证号等资料只保存在浏览器本地，但本地存储不等同于加密保险箱，请保护设备与浏览器账号。</span>
      </div>

      <div className="profile-groups">
        <div className="profile-group">
          <div className="group-heading">
            <div><h3>个人与联系信息</h3><p>身份、联系方式、英语证书及个人概述</p></div>
          </div>
          <div className="form-grid">
            {PERSONAL_FIELDS.map((field) => (
              <label key={field.key} className={field.inputType === 'textarea' ? 'form-field form-field--wide' : 'form-field'}>
                <EditableLabel
                  value={profile.fieldLabelOverrides[field.key] || field.label}
                  onChange={(newLabel) => setProfile((current) => ({
                    ...current,
                    fieldLabelOverrides: { ...current.fieldLabelOverrides, [field.key]: newLabel === field.label ? '' : newLabel },
                  }))}
                />
                {field.inputType === 'textarea' ? (
                  <textarea rows={field.key === 'summary' ? 4 : 3} value={profile[field.key]} placeholder={field.placeholder} onChange={(event) => updatePersonal(field.key, event.target.value)} />
                ) : (
                  <input
                    type={field.inputType}
                    min={field.key === 'age' ? 0 : undefined}
                    max={field.key === 'age' ? 120 : undefined}
                    autoComplete={field.key === 'idNumber' ? 'off' : undefined}
                    value={profile[field.key]}
                    placeholder={field.placeholder}
                    onChange={(event) => updatePersonal(field.key, event.target.value)}
                  />
                )}
              </label>
            ))}
          </div>
        </div>

        <div className="profile-group">
          <div className="group-heading">
            <div><h3>教育经历</h3><p>可分别添加本科、硕士、博士等多条记录</p></div>
            <button className="secondary-button" type="button" onClick={() => setProfile((current) => ({ ...current, educationHistory: [...current.educationHistory, createEducationEntry()] }))}>+ 新增教育</button>
          </div>
          {profile.educationHistory.length === 0 && <EmptyHistory text="暂无教育经历，点击“新增教育”开始填写。" />}
          {profile.educationHistory.map((entry, index) => (
            <article className="entry-card" key={entry.id}>
              <div className="entry-heading">
                <strong>{entry.level || entry.school || `教育经历 ${index + 1}`}</strong>
                <button className="remove-button" type="button" onClick={() => removeEntry('educationHistory', entry.id)}>删除</button>
              </div>
              <div className="form-grid">
                {EDUCATION_FIELDS.map((field) => <EntryInput key={field.key} field={field} value={entry[field.key]} onChange={(value) => updateEducation(entry.id, field.key, value)} />)}
              </div>
            </article>
          ))}
        </div>

        <div className="profile-group">
          <div className="group-heading">
            <div><h3>实习经历</h3><p>公司、岗位、时间和实习内容</p></div>
            <button className="secondary-button" type="button" onClick={() => setProfile((current) => ({ ...current, internshipHistory: [...current.internshipHistory, createExperienceEntry('internship')] }))}>+ 新增实习</button>
          </div>
          {profile.internshipHistory.length === 0 && <EmptyHistory text="暂无实习经历。" />}
          {profile.internshipHistory.map((entry, index) => (
            <article className="entry-card" key={entry.id}>
              <div className="entry-heading">
                <strong>{entry.company || entry.jobTitle || `实习经历 ${index + 1}`}</strong>
                <button className="remove-button" type="button" onClick={() => removeEntry('internshipHistory', entry.id)}>删除</button>
              </div>
              <div className="form-grid">
                {EXPERIENCE_FIELDS.map((field) => <EntryInput key={field.key} field={field} value={entry[field.key]} onChange={(value) => updateExperience('internshipHistory', entry.id, field.key, value)} />)}
              </div>
            </article>
          ))}
        </div>

        <div className="profile-group">
          <div className="group-heading">
            <div><h3>工作经历</h3><p>支持添加多段全职或其他工作经历</p></div>
            <button className="secondary-button" type="button" onClick={() => setProfile((current) => ({ ...current, workHistory: [...current.workHistory, createExperienceEntry('work')] }))}>+ 新增工作</button>
          </div>
          {profile.workHistory.length === 0 && <EmptyHistory text="暂无工作经历。" />}
          {profile.workHistory.map((entry, index) => (
            <article className="entry-card" key={entry.id}>
              <div className="entry-heading">
                <strong>{entry.company || entry.jobTitle || `工作经历 ${index + 1}`}</strong>
                <button className="remove-button" type="button" onClick={() => removeEntry('workHistory', entry.id)}>删除</button>
              </div>
              <div className="form-grid">
                {EXPERIENCE_FIELDS.map((field) => <EntryInput key={field.key} field={field} value={entry[field.key]} onChange={(value) => updateExperience('workHistory', entry.id, field.key, value)} />)}
              </div>
            </article>
          ))}
        </div>

        <div className="profile-group">
          <div className="group-heading">
            <div><h3>项目经历</h3><p>项目角色、技术栈、链接和成果描述</p></div>
            <button className="secondary-button" type="button" onClick={() => setProfile((current) => ({ ...current, projectHistory: [...current.projectHistory, createProjectEntry()] }))}>+ 新增项目</button>
          </div>
          {profile.projectHistory.length === 0 && <EmptyHistory text="暂无项目经历。" />}
          {profile.projectHistory.map((entry, index) => (
            <article className="entry-card" key={entry.id}>
              <div className="entry-heading">
                <strong>{entry.name || entry.role || `项目经历 ${index + 1}`}</strong>
                <button className="remove-button" type="button" onClick={() => removeEntry('projectHistory', entry.id)}>删除</button>
              </div>
              <div className="form-grid">
                {PROJECT_FIELDS.map((field) => <EntryInput key={field.key} field={field} value={entry[field.key]} onChange={(value) => updateProject(entry.id, field.key, value)} />)}
              </div>
            </article>
          ))}
        </div>

        <CustomFieldsGroup profile={profile} setProfile={setProfile} />
      </div>
    </section>
  );
}


function EditableLabel({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (!isEditing) {
    return (
      <span className="editable-label" title="点击编辑字段名" onClick={() => { setDraft(value); setIsEditing(true); }}>
        {value} <small className="edit-hint">✎</small>
      </span>
    );
  }
  return (
    <span className="editable-label editing">
      <input
        type="text"
        className="label-input"
        value={draft}
        autoFocus
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => { onChange(draft.trim() || value); setIsEditing(false); }}
        onKeyDown={(event) => { if (event.key === 'Enter') { onChange(draft.trim() || value); setIsEditing(false); } if (event.key === 'Escape') setIsEditing(false); }}
      />
    </span>
  );
}

function CustomFieldsGroup({ profile, setProfile }: { profile: ResumeProfile; setProfile: Dispatch<SetStateAction<ResumeProfile>> }) {
  function addCustomField() {
    setProfile((current) => ({ ...current, customFields: [...current.customFields, createCustomField()] }));
  }
  function updateCustomField(id: string, key: keyof CustomField, value: string) {
    setProfile((current) => ({ ...current, customFields: current.customFields.map((entry) => entry.id === id ? { ...entry, [key]: value } : entry) }));
  }
  function removeCustomField(id: string) {
    setProfile((current) => ({ ...current, customFields: current.customFields.filter((entry) => entry.id !== id) }));
  }

  return (
    <div className="profile-group">
      <div className="group-heading">
        <div><h3>自定义字段</h3><p>可自由添加任何字段，如父母职业、其他证书等</p></div>
        <button className="secondary-button" type="button" onClick={addCustomField}>+ 新增字段</button>
      </div>
      {profile.customFields.length === 0 && <EmptyHistory text={'暂无自定义字段。点击"新增字段"添加。'} />}
      {profile.customFields.map((entry, index) => (
        <article className="entry-card custom-field-card" key={entry.id}>
          <div className="entry-heading">
            <strong>{entry.label || `自定义字段 ${index + 1}`}</strong>
            <button className="remove-button" type="button" onClick={() => removeCustomField(entry.id)}>删除</button>
          </div>
          <div className="form-grid">
            <label className="form-field">
              <span>字段名称（用于显示和网页匹配）</span>
              <input type="text" value={entry.label} placeholder="如：父母职业" onChange={(event) => updateCustomField(entry.id, 'label', event.target.value)} />
            </label>
            <label className="form-field">
              <span>字段值</span>
              <input type="text" value={entry.value} placeholder="填写对应内容" onChange={(event) => updateCustomField(entry.id, 'value', event.target.value)} />
            </label>
            <label className="form-field form-field--wide">
              <span>匹配别名（逗号分隔，可选）</span>
              <input type="text" value={entry.matchAliases} placeholder="如：父亲职业, 母亲职业, parent occupation" onChange={(event) => updateCustomField(entry.id, 'matchAliases', event.target.value)} />
            </label>
          </div>
        </article>
      ))}
      <div className="label-overrides-section">
        <p className="label-overrides-tip">💡 内置字段标签也可以重命名：点击上方任意字段名右侧的 ✎ 图标即可修改显示名和匹配名。</p>
      </div>
    </div>
  );
}
