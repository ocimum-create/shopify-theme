'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { shopifyFetch } from './shopify';
import {
  CUSTOMER_CREATE_MUTATION,
  CUSTOMER_ACCESS_TOKEN_CREATE_MUTATION,
  CUSTOMER_ACCESS_TOKEN_DELETE_MUTATION,
  CUSTOMER_RECOVER_MUTATION,
  CUSTOMER_ACTIVATE_MUTATION,
  CUSTOMER_RESET_MUTATION,
  CUSTOMER_QUERY,
  CUSTOMER_ORDERS_QUERY,
  CUSTOMER_UPDATE_MUTATION,
  CUSTOMER_ADDRESS_CREATE_MUTATION,
  CUSTOMER_ADDRESS_UPDATE_MUTATION,
  CUSTOMER_ADDRESS_DELETE_MUTATION
} from './queries';

export interface CustomerAddress {
  id: string;
  firstName: string;
  lastName: string;
  company?: string;
  address1: string;
  address2?: string;
  city: string;
  province: string;
  country: string;
  zip: string;
  phone?: string;
}

export interface CustomerOrder {
  id: string;
  orderNumber: number;
  processedAt: string;
  financialStatus: string;
  fulfillmentStatus: string;
  currentTotalPrice: {
    amount: string;
    currencyCode: string;
  };
  lineItems: Array<{
    title: string;
    quantity: number;
    variant: {
      id: string;
      title: string;
      image?: {
        url: string;
        altText?: string;
      };
      price: {
        amount: string;
        currencyCode: string;
      };
    };
  }>;
  shippingAddress?: {
    firstName: string;
    lastName: string;
    address1: string;
    address2?: string;
    city: string;
    province: string;
    country: string;
    zip: string;
  };
}

export interface Customer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  acceptsMarketing: boolean;
  createdAt: string;
  updatedAt: string;
  defaultAddress?: CustomerAddress;
  addresses: CustomerAddress[];
}

interface CustomerAuthStore {
  // State
  customer: Customer | null;
  customerAccessToken: string | null;
  orders: CustomerOrder[];
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  _hasHydrated: boolean;

  // Actions
  register: (input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    acceptsMarketing?: boolean;
  }) => Promise<{ success: boolean; needsActivation?: boolean; error?: string }>;
  
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  
  logout: () => Promise<void>;
  
  recoverPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  
  activateAccount: (id: string, activationToken: string, password: string) => Promise<{ success: boolean; error?: string }>;
  
  resetPassword: (id: string, resetToken: string, password: string) => Promise<{ success: boolean; error?: string }>;
  
  fetchCustomerData: () => Promise<void>;
  
  fetchOrders: (first?: number, after?: string) => Promise<void>;
  
  updateCustomer: (input: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    acceptsMarketing?: boolean;
  }) => Promise<{ success: boolean; error?: string }>;
  
  createAddress: (address: Omit<CustomerAddress, 'id'>) => Promise<{ success: boolean; error?: string }>;
  
  updateAddress: (id: string, address: Omit<CustomerAddress, 'id'>) => Promise<{ success: boolean; error?: string }>;
  
  deleteAddress: (id: string) => Promise<{ success: boolean; error?: string }>;
  
  clearError: () => void;
}

export const useCustomerAuthStore = create<CustomerAuthStore>()(
  persist(
    (set, get) => ({
      // Initial state
      customer: null,
      customerAccessToken: null,
      orders: [],
      isAuthenticated: false,
      isLoading: false,
      error: null,
      _hasHydrated: false,

      // Register new customer
      register: async (input) => {
        set({ isLoading: true, error: null });
        
        try {
          const response = await shopifyFetch({
            query: CUSTOMER_CREATE_MUTATION,
            variables: { input }
          });

          if (response.data?.customerCreate?.customerUserErrors?.length > 0) {
            const error = response.data.customerCreate.customerUserErrors[0].message;
            set({ isLoading: false, error });
            return { success: false, error };
          }

          if (response.data?.customerCreate?.customer) {
            set({ isLoading: false });
            // Customer created successfully, they need to check email for activation
            return { success: true, needsActivation: true };
          }

          throw new Error('Failed to create customer account');
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Registration failed';
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Login customer
      login: async (email, password) => {
        set({ isLoading: true, error: null });
        
        try {
          const response = await shopifyFetch({
            query: CUSTOMER_ACCESS_TOKEN_CREATE_MUTATION,
            variables: {
              input: { email, password }
            }
          });

          if (response.data?.customerAccessTokenCreate?.customerUserErrors?.length > 0) {
            const error = response.data.customerAccessTokenCreate.customerUserErrors[0].message;
            set({ isLoading: false, error });
            return { success: false, error };
          }

          const accessToken = response.data?.customerAccessTokenCreate?.customerAccessToken?.accessToken;
          
          if (accessToken) {
            set({ 
              customerAccessToken: accessToken, 
              isAuthenticated: true,
              isLoading: false 
            });
            
            // Fetch customer data
            await get().fetchCustomerData();
            return { success: true };
          }

          throw new Error('Failed to create access token');
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Login failed';
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Logout customer
      logout: async () => {
        const { customerAccessToken } = get();
        
        if (customerAccessToken) {
          try {
            await shopifyFetch({
              query: CUSTOMER_ACCESS_TOKEN_DELETE_MUTATION,
              variables: { customerAccessToken }
            });
          } catch (error) {
            console.error('Error deleting access token:', error);
          }
        }

        set({
          customer: null,
          customerAccessToken: null,
          orders: [],
          isAuthenticated: false,
          error: null
        });
      },

      // Recover password
      recoverPassword: async (email) => {
        set({ isLoading: true, error: null });
        
        try {
          const response = await shopifyFetch({
            query: CUSTOMER_RECOVER_MUTATION,
            variables: { email }
          });

          if (response.data?.customerRecover?.customerUserErrors?.length > 0) {
            const error = response.data.customerRecover.customerUserErrors[0].message;
            set({ isLoading: false, error });
            return { success: false, error };
          }

          set({ isLoading: false });
          return { success: true };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Password recovery failed';
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Activate account with token from email
      activateAccount: async (id, activationToken, password) => {
        set({ isLoading: true, error: null });
        
        try {
          const response = await shopifyFetch({
            query: CUSTOMER_ACTIVATE_MUTATION,
            variables: {
              id: `gid://shopify/Customer/${id}`,
              input: {
                activationToken,
                password
              }
            }
          });

          if (response.data?.customerActivate?.customerUserErrors?.length > 0) {
            const error = response.data.customerActivate.customerUserErrors[0].message;
            set({ isLoading: false, error });
            return { success: false, error };
          }

          const accessToken = response.data?.customerActivate?.customerAccessToken?.accessToken;
          
          if (accessToken) {
            set({ 
              customerAccessToken: accessToken, 
              isAuthenticated: true,
              isLoading: false 
            });
            
            await get().fetchCustomerData();
            return { success: true };
          }

          throw new Error('Failed to activate account');
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Account activation failed';
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Reset password with token from email
      resetPassword: async (id, resetToken, password) => {
        set({ isLoading: true, error: null });
        
        try {
          const response = await shopifyFetch({
            query: CUSTOMER_RESET_MUTATION,
            variables: {
              id: `gid://shopify/Customer/${id}`,
              input: {
                resetToken,
                password
              }
            }
          });

          if (response.data?.customerReset?.customerUserErrors?.length > 0) {
            const error = response.data.customerReset.customerUserErrors[0].message;
            set({ isLoading: false, error });
            return { success: false, error };
          }

          const accessToken = response.data?.customerReset?.customerAccessToken?.accessToken;
          
          if (accessToken) {
            set({ 
              customerAccessToken: accessToken, 
              isAuthenticated: true,
              isLoading: false 
            });
            
            await get().fetchCustomerData();
            return { success: true };
          }

          throw new Error('Failed to reset password');
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Password reset failed';
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Fetch customer data
      fetchCustomerData: async () => {
        const { customerAccessToken } = get();
        if (!customerAccessToken) return;

        set({ isLoading: true });
        
        try {
          const response = await shopifyFetch({
            query: CUSTOMER_QUERY,
            variables: { customerAccessToken }
          });

          const customerData = response.data?.customer;
          
          if (customerData) {
            const customer: Customer = {
              id: customerData.id,
              email: customerData.email,
              firstName: customerData.firstName,
              lastName: customerData.lastName,
              phone: customerData.phone,
              acceptsMarketing: customerData.acceptsMarketing,
              createdAt: customerData.createdAt,
              updatedAt: customerData.updatedAt,
              defaultAddress: customerData.defaultAddress,
              addresses: customerData.addresses.edges.map((edge: any) => edge.node)
            };

            set({ customer, isLoading: false });
          }
        } catch (error) {
          console.error('Error fetching customer data:', error);
          set({ isLoading: false });
        }
      },

      // Fetch customer orders
      fetchOrders: async (first = 10, after) => {
        const { customerAccessToken } = get();
        if (!customerAccessToken) return;

        set({ isLoading: true });
        
        try {
          const response = await shopifyFetch({
            query: CUSTOMER_ORDERS_QUERY,
            variables: { customerAccessToken, first, after }
          });

          const ordersData = response.data?.customer?.orders?.edges || [];
          const orders: CustomerOrder[] = ordersData.map((edge: any) => ({
            id: edge.node.id,
            orderNumber: edge.node.orderNumber,
            processedAt: edge.node.processedAt,
            financialStatus: edge.node.financialStatus,
            fulfillmentStatus: edge.node.fulfillmentStatus,
            currentTotalPrice: edge.node.currentTotalPrice,
            lineItems: edge.node.lineItems.edges.map((lineEdge: any) => ({
              title: lineEdge.node.title,
              quantity: lineEdge.node.quantity,
              variant: lineEdge.node.variant
            })),
            shippingAddress: edge.node.shippingAddress
          }));

          set({ orders, isLoading: false });
        } catch (error) {
          console.error('Error fetching orders:', error);
          set({ isLoading: false });
        }
      },

      // Update customer information
      updateCustomer: async (input) => {
        const { customerAccessToken } = get();
        if (!customerAccessToken) return { success: false, error: 'Not authenticated' };

        set({ isLoading: true, error: null });
        
        try {
          const response = await shopifyFetch({
            query: CUSTOMER_UPDATE_MUTATION,
            variables: { customerAccessToken, customer: input }
          });

          if (response.data?.customerUpdate?.customerUserErrors?.length > 0) {
            const error = response.data.customerUpdate.customerUserErrors[0].message;
            set({ isLoading: false, error });
            return { success: false, error };
          }

          // Refresh customer data
          await get().fetchCustomerData();
          return { success: true };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Update failed';
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Create new address
      createAddress: async (address) => {
        const { customerAccessToken } = get();
        if (!customerAccessToken) return { success: false, error: 'Not authenticated' };

        set({ isLoading: true, error: null });
        
        try {
          const response = await shopifyFetch({
            query: CUSTOMER_ADDRESS_CREATE_MUTATION,
            variables: { customerAccessToken, address }
          });

          if (response.data?.customerAddressCreate?.customerUserErrors?.length > 0) {
            const error = response.data.customerAddressCreate.customerUserErrors[0].message;
            set({ isLoading: false, error });
            return { success: false, error };
          }

          // Refresh customer data
          await get().fetchCustomerData();
          return { success: true };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Address creation failed';
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Update existing address
      updateAddress: async (id, address) => {
        const { customerAccessToken } = get();
        if (!customerAccessToken) return { success: false, error: 'Not authenticated' };

        set({ isLoading: true, error: null });
        
        try {
          const response = await shopifyFetch({
            query: CUSTOMER_ADDRESS_UPDATE_MUTATION,
            variables: { customerAccessToken, id, address }
          });

          if (response.data?.customerAddressUpdate?.customerUserErrors?.length > 0) {
            const error = response.data.customerAddressUpdate.customerUserErrors[0].message;
            set({ isLoading: false, error });
            return { success: false, error };
          }

          // Refresh customer data
          await get().fetchCustomerData();
          return { success: true };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Address update failed';
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Delete address
      deleteAddress: async (id) => {
        const { customerAccessToken } = get();
        if (!customerAccessToken) return { success: false, error: 'Not authenticated' };

        set({ isLoading: true, error: null });
        
        try {
          const response = await shopifyFetch({
            query: CUSTOMER_ADDRESS_DELETE_MUTATION,
            variables: { customerAccessToken, id }
          });

          if (response.data?.customerAddressDelete?.customerUserErrors?.length > 0) {
            const error = response.data.customerAddressDelete.customerUserErrors[0].message;
            set({ isLoading: false, error });
            return { success: false, error };
          }

          // Refresh customer data
          await get().fetchCustomerData();
          return { success: true };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Address deletion failed';
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Clear error
      clearError: () => set({ error: null })
    }),
    {
      name: 'customer-auth-storage',
      partialize: (state) => ({
        customer: state.customer,
        customerAccessToken: state.customerAccessToken,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state._hasHydrated = true;
          // Fetch fresh customer data on hydration if authenticated
          if (state.isAuthenticated && state.customerAccessToken) {
            state.fetchCustomerData();
          }
        }
      },
    }
  )
);