// @vitest-environment happy-dom

import { beforeEach, describe, expect, it } from 'vitest';
import { scanDocument } from './domScanner';
import { createEmptyProfile, createExperienceEntry } from './resume';

function internshipRow(): string {
  return `
    <div class="experience-row">
      <div class="form-item">
        <div class="form-item-label">公司名称</div>
        <div class="field-container"><div class="wrapper"><input type="text"></div></div>
      </div>
      <div class="form-item">
        <div class="form-item-label">在职时间</div>
        <div class="field-container"><div class="wrapper date-range">
          <input type="text" placeholder="开始时间">
          <input type="text" placeholder="结束时间">
        </div></div>
      </div>
      <div class="form-item">
        <div class="form-item-label">工作内容</div>
        <div class="field-container"><div class="wrapper"><textarea></textarea></div></div>
      </div>
    </div>`;
}

function bossGroupPartItem(): string {
  const label = (text: string) => `
    <div class="form-item-label">
      <div class="form-label-tips"><div class="label-text-container"><span class="label-text">${text}</span></div></div>
    </div>`;
  return `
    <div class="group-part-item" data-group-id="INTERNSHIP" data-part-id="example-part">
      <div class="group-part-item-content">
        <div class="form-item is-no-asterisk">
          ${label('公司名称')}
          <div class="form-item-content"><div class="field-container"><div class="wrapper">
            <div class="ui-input"><div class="input-wrap"><input type="text" placeholder="请输入"></div></div>
          </div></div></div>
        </div>
        <div class="form-item is-no-asterisk">
          ${label('在职时间')}
          <div class="form-item-content"><div class="field-container"><div class="wrapper">
            <div class="date-picker-range-wrapper">
              <div class="ui-date-picker"><div class="input-wrap"><input type="text" placeholder="开始时间" readonly></div></div>
              <span>至</span>
              <div class="ui-date-picker"><div class="input-wrap"><input type="text" placeholder="结束时间" readonly></div></div>
            </div>
          </div></div></div>
        </div>
        <div class="form-item is-no-asterisk">
          ${label('工作内容')}
          <div class="form-item-content"><div class="field-container"><div class="wrapper">
            <div class="ui-textarea"><div class="input-wrap"><textarea placeholder="请输入"></textarea></div></div>
          </div></div></div>
        </div>
      </div>
    </div>`;
}

describe('DOM field scanner', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('recognizes repeated BOSS-like internship fields and only the actual phone input', () => {
    document.body.innerHTML = `
      <section class="internship-section">
        <h2>实习经历</h2>
        ${internshipRow()}
        ${internshipRow()}
      </section>
      <div class="form-item">
        <div class="form-item-label">联系电话</div>
        <div class="field-container"><div class="wrapper"><div class="phone-combine">
          <div class="area-code-select" role="combobox">
            <input type="text" role="combobox" readonly value="+86">
          </div>
          <input class="phone-input" type="tel">
        </div></div></div>
      </div>`;

    const profile = createEmptyProfile();
    profile.phone = '13800000000';
    profile.internshipHistory = [
      createExperienceEntry('internship', {
        company: '示例科技有限公司', startDate: '2024-01', endDate: '2024-06', description: '负责功能开发',
      }),
      createExperienceEntry('internship', {
        company: '示例创新有限公司', startDate: '2024-07', endDate: '2024-12', description: '负责测试验证',
      }),
    ];

    const matches = scanDocument(document, profile);

    expect(matches.filter((match) => match.field === 'phone')).toHaveLength(1);
    expect(matches.filter((match) => match.field === 'internshipCompany').map((match) => match.value))
      .toEqual(['示例科技有限公司', '示例创新有限公司']);
    expect(matches.filter((match) => match.field === 'internshipStartDate').map((match) => match.value))
      .toEqual(['2024-01', '2024-07']);
    expect(matches.filter((match) => match.field === 'internshipEndDate').map((match) => match.value))
      .toEqual(['2024-06', '2024-12']);
    expect(matches.filter((match) => match.field === 'internshipDescription').map((match) => match.value))
      .toEqual(['负责功能开发', '负责测试验证']);
  });


  it('recognizes deeply nested BOSS GroupPartItem internship fields', () => {
    document.body.innerHTML = `
      <div class="render-map-container">
        <div class="group-part-container" id="example-internship-group">
          <div class="group-part-title">
            <div class="text-part">
              <div class="form-label-tips"><div class="label-text-container"><span class="label-text">实习经历</span></div></div>
            </div>
          </div>
          ${bossGroupPartItem()}
          ${bossGroupPartItem()}
        </div>
      </div>`;
    const profile = createEmptyProfile();
    profile.internshipHistory = [
      createExperienceEntry('internship', {
        company: '示例甲公司', startDate: '2025-01', endDate: '2025-06', description: '负责示例甲工作',
      }),
      createExperienceEntry('internship', {
        company: '示例乙公司', startDate: '2025-07', endDate: '2025-12', description: '负责示例乙工作',
      }),
    ];

    const matches = scanDocument(document, profile);

    expect(matches.filter((match) => match.field === 'internshipCompany').map((match) => match.value))
      .toEqual(['示例甲公司', '示例乙公司']);
    expect(matches.filter((match) => match.field === 'internshipStartDate').map((match) => match.value))
      .toEqual(['2025-01', '2025-07']);
    expect(matches.filter((match) => match.field === 'internshipEndDate').map((match) => match.value))
      .toEqual(['2025-06', '2025-12']);
    expect(matches.filter((match) => match.field === 'internshipDescription').map((match) => match.value))
      .toEqual(['负责示例甲工作', '负责示例乙工作']);
  });
  it('does not use technical ancestor class names as visible field aliases', () => {
    document.body.innerHTML = '<div class="phone-input input-wrap field-container"><input type="text"></div>';
    const profile = createEmptyProfile();
    profile.phone = '13800000000';

    expect(scanDocument(document, profile)).toEqual([]);
  });

  it('recognizes a generic custom combobox without a nested native input', () => {
    document.body.innerHTML = `
      <div class="form-item">
        <div class="form-item-label">籍贯</div>
        <div class="field-container">
          <div role="combobox" aria-haspopup="listbox" tabindex="0"><span>请选择</span></div>
        </div>
      </div>`;
    const profile = createEmptyProfile();
    profile.householdRegistration = '示例省示例市';

    const matches = scanDocument(document, profile);

    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({ field: 'householdRegistration', value: '示例省示例市' });
  });
});
