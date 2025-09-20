'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useCustomerAuthStore } from '@/lib/customer-auth-store';
import AuthForms from './AuthForms';
import { User, Package, MapPin, Settings, LogOut } from 'lucide-react';
import Link from 'next/link';

export default function CustomerAccountButton() {
  const { customer, isAuthenticated, logout, _hasHydrated } = useCustomerAuthStore();
  const [showAuthModal, setShowAuthModal] = useState(false);

  const handleLogout = async () => {
    await logout();
  };

  // Don't render anything until hydrated to prevent hydration mismatch
  if (!_hasHydrated) {
    return (
      <Button variant="ghost" size="sm" className="hover:bg-gray-50 rounded-xl" disabled>
        <User className="h-5 w-5" />
      </Button>
    );
  }

  if (!isAuthenticated || !customer) {
    return (
      <>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAuthModal(true)}
          className="hover:bg-gray-50 rounded-xl"
          title="Sign in"
        >
          <User className="h-5 w-5" />
        </Button>

        <AuthForms
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
        />
      </>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="hover:bg-gray-50 rounded-xl">
          <User className="h-5 w-5" />
          <span className="hidden sm:inline ml-2">
            Hi, {customer.firstName}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">
              {customer.firstName} {customer.lastName}
            </p>
            <p className="text-xs leading-none text-muted-foreground">
              {customer.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account" className="cursor-pointer">
            <User className="mr-2 h-4 w-4" />
            <span>My Account</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account/orders" className="cursor-pointer">
            <Package className="mr-2 h-4 w-4" />
            <span>Order History</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account/addresses" className="cursor-pointer">
            <MapPin className="mr-2 h-4 w-4" />
            <span>Addresses</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account/settings" className="cursor-pointer">
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
          <LogOut className="mr-2 h-4 w-4" />
          <span>Sign Out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}