import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  INITIAL_BANKS,
  INITIAL_NOTIFICATIONS,
  INITIAL_OFFERS,
  INITIAL_REWARDS,
  INITIAL_TRANSACTIONS,
  INITIAL_USER,
} from '@/data/mockData';
import type {
  BankAccount,
  ConfirmationDialogConfig,
  NotificationItem,
  OfferItem,
  RewardItem,
  ToastState,
  ToastVariant,
  Transaction,
  TransactionCategory,
  UserProfile,
} from '@/types';
import { getInitials } from '@/utils/formatters';

export interface ExecutePaymentParams {
  recipientName: string;
  recipientSubtitle: string;
  amount: number;
  bankId: string;
  category: TransactionCategory;
  avatarColor?: string;
  simulateFailure?: boolean;
}

export interface ExecutePaymentResult {
  success: boolean;
  transaction: Transaction;
  failureReason?: string;
}

export interface SelfTransferParams {
  fromBankId: string;
  toBankId: string;
  amount: number;
  note?: string;
}

interface AppState {
  user: UserProfile;
  banks: BankAccount[];
  transactions: Transaction[];
  offers: OfferItem[];
  notifications: NotificationItem[];
  rewards: RewardItem[];
  cashbackBalance: number;
  hiddenTransactionIds: string[];
  recentSearches: string[];
  balanceVisible: boolean;
  upiLiteEnabled: boolean;
  biometricLockEnabled: boolean;
  notificationsEnabled: boolean;
  darkModeEnabled: boolean;
  hapticsEnabled: boolean;

  // Ephemeral UI state (not persisted)
  toast: ToastState | null;
  dialog: ConfirmationDialogConfig | null;

  // Actions
  updateUserProfile: (patch: Partial<Pick<UserProfile, 'name' | 'email' | 'upiId'>>) => void;
  toggleBalanceVisibility: () => void;
  toggleUpiLite: () => void;
  toggleBiometricLock: () => void;
  toggleNotifications: () => void;
  toggleDarkMode: () => void;
  toggleHaptics: () => void;
  setPrimaryBank: (bankId: string) => void;
  claimOffer: (offerId: string) => void;
  redeemReward: (rewardId: string) => void;
  markNotificationRead: (notificationId: string) => void;
  toggleNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  toggleHideTransaction: (transactionId: string) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  addDemoTransaction: (txn: Omit<Transaction, 'id' | 'date' | 'time' | 'upiRef'>) => void;
  executeDemoPayment: (params: ExecutePaymentParams) => ExecutePaymentResult;
  executeSelfTransfer: (params: SelfTransferParams) => ExecutePaymentResult;
  showToast: (message: string, variant?: ToastVariant, description?: string) => void;
  hideToast: () => void;
  openDialog: (config: ConfirmationDialogConfig) => void;
  closeDialog: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      user: INITIAL_USER,
      banks: INITIAL_BANKS,
      transactions: INITIAL_TRANSACTIONS,
      offers: INITIAL_OFFERS,
      notifications: INITIAL_NOTIFICATIONS,
      rewards: INITIAL_REWARDS,
      cashbackBalance: 1245,
      hiddenTransactionIds: [],
      recentSearches: ['Mobile Recharge', 'Electricity Bill', 'Paytm Gold'],
      balanceVisible: false,
      upiLiteEnabled: true,
      biometricLockEnabled: true,
      notificationsEnabled: true,
      darkModeEnabled: false,
      hapticsEnabled: true,
      toast: null,
      dialog: null,

      updateUserProfile: (patch) =>
        set((state) => ({
          user: { ...state.user, ...patch },
        })),

      toggleBalanceVisibility: () =>
        set((state) => ({ balanceVisible: !state.balanceVisible })),

      toggleUpiLite: () =>
        set((state) => ({ upiLiteEnabled: !state.upiLiteEnabled })),

      toggleBiometricLock: () =>
        set((state) => ({ biometricLockEnabled: !state.biometricLockEnabled })),

      toggleNotifications: () =>
        set((state) => ({ notificationsEnabled: !state.notificationsEnabled })),

      toggleDarkMode: () =>
        set((state) => ({ darkModeEnabled: !state.darkModeEnabled })),

      toggleHaptics: () =>
        set((state) => ({ hapticsEnabled: !state.hapticsEnabled })),

      setPrimaryBank: (bankId) =>
        set((state) => ({
          banks: state.banks.map((b) => ({
            ...b,
            isPrimary: b.id === bankId,
          })),
        })),

      claimOffer: (offerId) =>
        set((state) => ({
          offers: state.offers.map((o) =>
            o.id === offerId ? { ...o, claimed: true } : o
          ),
        })),

      redeemReward: (rewardId) =>
        set((state) => {
          const target = state.rewards.find((r) => r.id === rewardId);
          if (!target || target.status === 'redeemed') return state;
          return {
            cashbackBalance: state.cashbackBalance + target.amount,
            rewards: state.rewards.map((r) =>
              r.id === rewardId ? { ...r, status: 'redeemed' } : r
            ),
          };
        }),

      markNotificationRead: (notificationId) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === notificationId ? { ...n, read: true } : n
          ),
        })),

      toggleNotificationRead: (notificationId) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === notificationId ? { ...n, read: !n.read } : n
          ),
        })),

      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        })),

      clearNotifications: () => set({ notifications: [] }),

      toggleHideTransaction: (transactionId) =>
        set((state) => {
          const exists = state.hiddenTransactionIds.includes(transactionId);
          return {
            hiddenTransactionIds: exists
              ? state.hiddenTransactionIds.filter((id) => id !== transactionId)
              : [...state.hiddenTransactionIds, transactionId],
          };
        }),

      addRecentSearch: (query) => {
        const trimmed = query.trim();
        if (!trimmed) return;
        const current = get().recentSearches.filter(
          (item) => item.toLowerCase() !== trimmed.toLowerCase()
        );
        set({ recentSearches: [trimmed, ...current].slice(0, 6) });
      },

      clearRecentSearches: () => set({ recentSearches: [] }),

      addDemoTransaction: (txn) => {
        const now = new Date();
        const time = now.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });
        const newTxn: Transaction = {
          ...txn,
          id: `txn-${Date.now()}`,
          date: 'Today',
          time: time.toUpperCase(),
          upiRef: `${Math.floor(400000000000 + Math.random() * 99999999999)}`,
        };
        set((state) => ({
          transactions: [newTxn, ...state.transactions],
        }));
      },

      executeDemoPayment: (params) => {
        const state = get();
        const bank =
          state.banks.find((b) => b.id === params.bankId) ?? state.banks[0];
        const now = new Date();
        const time = now
          .toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          })
          .toUpperCase();
        const upiRef = `PTM${Math.floor(400000000000 + Math.random() * 99999999999)}`;

        const insufficient = bank.balance < params.amount;
        const shouldFail = Boolean(params.simulateFailure) || insufficient;
        const failureReason = insufficient
          ? `Insufficient balance in ${bank.bankName} ${bank.maskedNumber}.`
          : params.simulateFailure
            ? 'Bank server temporarily declined the UPI authorization. No amount was debited.'
            : undefined;

        const newTxn: Transaction = {
          id: `txn-${Date.now()}`,
          title: params.recipientName,
          subtitle: params.recipientSubtitle,
          amount: params.amount,
          type: 'debit',
          status: shouldFail ? 'failed' : 'completed',
          category: params.category,
          date: 'Today',
          time,
          upiRef,
          bankName: `${bank.bankName} ${bank.maskedNumber}`,
          avatarInitials: getInitials(params.recipientName),
          avatarColor: params.avatarColor ?? '#002970',
        };

        set((current) => ({
          transactions: [newTxn, ...current.transactions],
          banks: shouldFail
            ? current.banks
            : current.banks.map((b) =>
                b.id === bank.id
                  ? { ...b, balance: Math.max(0, Number((b.balance - params.amount).toFixed(2))) }
                  : b
              ),
        }));

        return {
          success: !shouldFail,
          transaction: newTxn,
          failureReason,
        };
      },

      executeSelfTransfer: (params) => {
        const state = get();
        const fromBank =
          state.banks.find((b) => b.id === params.fromBankId) ?? state.banks[0];
        const toBank =
          state.banks.find((b) => b.id === params.toBankId) ?? state.banks[1];
        const now = new Date();
        const time = now
          .toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          })
          .toUpperCase();
        const upiRef = `PTM${Math.floor(400000000000 + Math.random() * 99999999999)}`;

        const insufficient = fromBank.balance < params.amount;
        const failureReason = insufficient
          ? `Insufficient balance in ${fromBank.bankName} ${fromBank.maskedNumber}.`
          : undefined;

        const newTxn: Transaction = {
          id: `txn-${Date.now()}`,
          title: `Self Transfer to ${toBank.bankName}`,
          subtitle:
            params.note?.trim() ||
            `From ${fromBank.bankName} ${fromBank.maskedNumber} to ${toBank.maskedNumber}`,
          amount: params.amount,
          type: 'debit',
          status: insufficient ? 'failed' : 'completed',
          category: 'bank',
          date: 'Today',
          time,
          upiRef,
          bankName: `${fromBank.bankName} ${fromBank.maskedNumber}`,
          avatarInitials: 'ST',
          avatarColor: '#002970',
        };

        set((current) => ({
          transactions: [newTxn, ...current.transactions],
          banks: insufficient
            ? current.banks
            : current.banks.map((b) => {
                if (b.id === fromBank.id) {
                  return {
                    ...b,
                    balance: Math.max(0, Number((b.balance - params.amount).toFixed(2))),
                  };
                }
                if (b.id === toBank.id) {
                  return {
                    ...b,
                    balance: Number((b.balance + params.amount).toFixed(2)),
                  };
                }
                return b;
              }),
        }));

        return {
          success: !insufficient,
          transaction: newTxn,
          failureReason,
        };
      },

      showToast: (message, variant = 'info', description) =>
        set({
          toast: {
            id: `${Date.now()}`,
            message,
            description,
            variant,
          },
        }),

      hideToast: () => set({ toast: null }),

      openDialog: (config) => set({ dialog: config }),

      closeDialog: () => set({ dialog: null }),
    }),
    {
      name: 'paytm-clone-storage-v3',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        banks: state.banks,
        transactions: state.transactions,
        offers: state.offers,
        notifications: state.notifications,
        rewards: state.rewards,
        cashbackBalance: state.cashbackBalance,
        hiddenTransactionIds: state.hiddenTransactionIds,
        recentSearches: state.recentSearches,
        balanceVisible: state.balanceVisible,
        upiLiteEnabled: state.upiLiteEnabled,
        biometricLockEnabled: state.biometricLockEnabled,
        notificationsEnabled: state.notificationsEnabled,
        darkModeEnabled: state.darkModeEnabled,
        hapticsEnabled: state.hapticsEnabled,
      }),
    }
  )
);
