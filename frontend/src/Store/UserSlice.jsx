// frontend-react/src/Store/UserSlice.jsx
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * 用户角色 Store
 * 管理当前玩家角色信息
 */
const useUserStore = create(
  persist(
    (set, get) => ({
      // 当前用户角色
      currentUserRole: { name: '', description: '' },

      // 设置用户角色
      setCurrentUserRole: (role) => {
        set({ currentUserRole: role });
      },

      // 清除用户角色
      clearCurrentUserRole: () => {
        set({ currentUserRole: { name: '', description: '' } });
      },

      // 更新用户角色名称
      updateRoleName: (name) => {
        set((state) => ({
          currentUserRole: { ...state.currentUserRole, name }
        }));
      },

      // 更新用户角色描述
      updateRoleDescription: (description) => {
        set((state) => ({
          currentUserRole: { ...state.currentUserRole, description }
        }));
      }
    }),
    {
      name: 'user-role-storage', // localStorage key
      partialize: (state) => ({ 
        currentUserRole: state.currentUserRole 
      })
    }
  )
);

export default useUserStore;
