import React from 'react';
import { Outlet } from 'react-router-dom';

// ============================================================
// AUTHENTICATION LAYOUT
// ============================================================

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-neutral-50">
      {/* Left side: Branding / Image */}
      <div className="hidden md:flex md:w-1/2 flex-col justify-center items-center bg-primary text-white p-12 relative overflow-hidden">
        {/* Abstract background pattern */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent bg-[length:20px_20px]" />
        
        <div className="relative z-10 max-w-md">
          <h1 className="text-4xl font-bold mb-4">DriveHub</h1>
          <p className="text-lg text-blue-100">
            Hệ thống quản lý trung tâm đào tạo lái xe toàn diện. Nâng cao hiệu suất vận hành và mang lại trải nghiệm tốt nhất cho học viên.
          </p>
        </div>
      </div>

      {/* Right side: Form container */}
      <div className="flex flex-1 flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="md:hidden text-center mb-8">
            <h1 className="text-3xl font-bold text-primary">DriveHub</h1>
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
