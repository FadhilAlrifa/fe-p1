// src/components/Sidebar.js

import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const navItems = [
    { name: "Dashboard", icon: "📊", path: "/", type: "link" },

    { 
        name: "Produksi",
        icon: "🏭",
        type: "dropdown",
        children: [
            { name: "Produksi Pabrik", path: "/produksi/pabrik", group: "Pabrik" },
            { name: "Input Pabrik", path: "/input/pabrik", group: "Pabrik" },
            { name: "Produksi BKS", path: "/produksi/bks", group: "BKS" },
            { name: "Input BKS", path: "/input/bks", group: "BKS" }
        ]
    },

    { 
        name: "Penjumboan",
        icon: "➕",
        type: "dropdown",
        children: [
            { name: "Dashboard Polysling", path: "/penjumboan", group: "Penjumboan" },
            { name: "Input Penjumboan", path: "/input/penjumboan", group: "Penjumboan" }
        ]
    },

    { 
        name: "Pemuatan",
        icon: "🚢",
        type: "dropdown",
        children: [
            { name: "Dashboard Pemuatan", path: "/pemuatan", group: "Pemuatan" },
            { name: "Input Pemuatan", path: "/input/pemuatan", group: "Pemuatan" }
        ]
    },

    { 
        name: "Packing Plant",
        icon: "📦",
        type: "dropdown",
        children: [
            { name: "Dashboard PP", path: "/packing-plant/dashboard", group: "Packing Plant" },
            { name: "Input PP", path: "/input/packing-plant", group: "Packing Plant" }
        ]
    }
];

export default function Sidebar() {
    const [openMenu, setOpenMenu] = useState(null);
    const location = useLocation();
    const { user } = useAuth();

    const canShowInput = (groupName) => {
        if (!user) return false;
        if (["superuser", "admin"].includes(user.role)) return true;
        if (user.role === "entry_admin") {
            const allowed = user.allowed_groups?.split(',').map(g => g.trim());
            return allowed?.includes(groupName);
        }
        return false;
    };

    const toggleMenu = (name) => setOpenMenu(openMenu === name ? null : name);
    const activeParent = (item) => item.children?.some(c => location.pathname.startsWith(c.path));

    return (
        <div className="w-64 bg-white/90 backdrop-blur-md border-r border-gray-200 shadow-xl min-h-screen flex flex-col">
            
            {/* Header */}
            <div className="px-6 py-5 border-b bg-white/40 backdrop-blur-xl shadow-sm">
                <h1 className="text-lg font-semibold text-gray-900">Navigation Panel</h1>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-2 overflow-y-auto">

                {navItems.map(item => {
                    const active = activeParent(item);

                    return (
                        <div key={item.name}>
                            
                            {/* === DROPDOWN ITEM === */}
                            {item.type === "dropdown" ? (
                                <>
                                    <button 
                                        onClick={() => toggleMenu(item.name)}
                                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all
                                                    ${active ? "bg-blue-600 text-white shadow-lg" : "hover:bg-gray-100 text-gray-700"}`}>
                                        <span className="text-lg">{item.icon}</span>
                                        <span>{item.name}</span>
                                        <span className="ml-auto opacity-70">{openMenu === item.name ? "▲" : "▼"}</span>
                                    </button>

                                    {/* Dropdown content */}
                                    {openMenu === item.name && (
                                        <div className="pl-8 py-2 space-y-1">
                                            {item.children?.map(sub => {
                                                const isInput = sub.path.includes("/input");
                                                if (isInput && !canShowInput(sub.group)) return null;

                                                return (
                                                    <NavLink
                                                        key={sub.name}
                                                        to={sub.path}
                                                        className={({ isActive }) =>
                                                            `block px-3 py-2 rounded-lg text-sm transition 
                                                             ${isActive ? "bg-blue-50 text-blue-700 font-semibold" : "text-gray-600 hover:bg-gray-50"}`
                                                        }
                                                    >
                                                        • {sub.name}
                                                    </NavLink>
                                                );
                                            })}
                                        </div>
                                    )}
                                </>
                            ) : (
                                /* === SINGLE ITEM === */
                                <NavLink
                                    to={item.path}
                                    end
                                    className={({ isActive }) =>
                                        `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition
                                         ${isActive ? "bg-blue-600 text-white shadow-lg" : "hover:bg-gray-100 text-gray-700"}`
                                    }
                                >
                                    <span className="text-xl">{item.icon}</span>
                                    {item.name}
                                </NavLink>
                            )}
                        </div>
                    );
                })}
            </nav>
        </div>
    );
}
