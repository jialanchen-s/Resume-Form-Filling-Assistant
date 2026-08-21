import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: '简历助手',
    description: '在本地管理简历资料，预览并确认后填写网页表单。',
    permissions: ['storage', 'activeTab'],
    action: {
      default_title: '简历助手',
    },
  },
});
