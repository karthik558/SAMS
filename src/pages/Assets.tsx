import { usePermissions } from "@/hooks/use-permissions";
import { useEffect, useMemo, useState, useCallback, Fragment } from "react";
import { useNavigate, useSearchParams } from 'react-router-dom';
import { isDemoMode } from "@/lib/demo";
import { cn } from "@/lib/utils";
import { PageSkeleton, TableSkeleton } from "@/components/ui/page-skeletons";
import { AssetForm } from "@/components/assets/AssetForm";
import { AssetCompareDialog } from "@/components/assets/AssetCompareDialog";
import { EmptyState, ErrorState } from "@/components/common/EmptyState";
import { FilterChips, type FilterChip } from "@/components/common/FilterChips";
import { useConfirm } from "@/components/common/ConfirmDialog";
import { downloadCsv, downloadSimplePdf, printRows } from "@/lib/tableExport";
import { BulkImportModal } from "@/components/assets/BulkImportModal";
import { QRCodeGenerator } from "@/components/qr/QRCodeGenerator";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import StatusChip from "@/components/ui/status-chip";
import MetricCard from "@/components/ui/metric-card";
import { 
  Package, 
  Search, 
  Filter, 
  Plus, 
  Edit, 
  Trash2, 
  QrCode,
  Calendar,
  AlertTriangle,
  ShieldCheck,
  Users,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  Upload,
  Copy,
  Download,
  Printer,
  FileText,
} from "lucide-react";
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { hasSupabaseEnv } from "@/lib/supabaseClient";
import { listAssets, createAsset, updateAsset, deleteAsset as sbDeleteAsset, type Asset as SbAsset } from "@/services/assets";
import { checkLicenseBeforeCreate } from '@/services/license';
import { LicenseExceedModal } from '@/components/assets/LicenseExceedModal';
import { listProperties, type Property } from "@/services/properties";
import { listDepartments } from "@/services/departments";
import { getAccessiblePropertyIdsForCurrentUser } from "@/services/userAccess";
import { listItemTypes } from "@/services/itemTypes";
import { createQRCode, updateQRCode, type QRCode as SbQRCode } from "@/services/qrcodes";
import { submitApproval, listApprovals, type ApprovalRequest } from "@/services/approvals";
import RequestEditModal from "@/components/assets/RequestEditModal";
import { listFinalApproverPropsForUser } from "@/services/finalApprover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { composeQrWithLabel, composeQrGridSheet, composeQrA4Sheet, LABEL_PRESETS, printImagesAsLabels } from "@/lib/qr";
import QRCode from "qrcode";
import { logActivity } from "@/services/activity";
import { getCurrentUserId } from "@/services/permissions";
import { canUserEdit } from "@/services/permissions";
import { Checkbox } from "@/components/ui/checkbox";
import DateRangePicker, { type DateRange } from "@/components/ui/date-range-picker";
import PageHeader from "@/components/layout/PageHeader";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import { useTablePreferences } from "@/components/table/useTablePreferences";
import ColumnChooser, { type ColumnDef } from "@/components/table/ColumnChooser";
import { listUserDepartmentAccess } from "@/services/userDeptAccess";
import { Pagination } from "@/components/ui/pagination";

const CATALOGUE_VIEW_KEY = "sams_assets_catalogue_view";
const GROUPS_PER_PAGE = 25;

function readCatalogueView(): any {
  try {
    const raw = localStorage.getItem(CATALOGUE_VIEW_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Mock data fallback
const mockAssets = [
  {
    id: "AST-001",
    name: "Dell Laptop XPS 13",
    type: "Electronics",
    property: "Main Office",
    quantity: 5,
    purchaseDate: "2024-01-15",
    expiryDate: "2027-01-15",
    poNumber: "PO-2024-001",
    condition: "Excellent",
    status: "Active",
    amcEnabled: true,
    amcStartDate: "2024-03-01",
    amcEndDate: "2025-03-01",
  },
  {
    id: "AST-002", 
    name: "Office Chair Ergonomic",
    type: "Furniture",
    property: "Branch Office",
    quantity: 12,
    purchaseDate: "2023-08-20",
    expiryDate: "2028-08-20",
    poNumber: "PO-2023-045",
    condition: "Good",
    status: "Active"
  },
  {
    id: "AST-003",
    name: "Industrial Printer HP",
    type: "Electronics", 
    property: "Warehouse",
    quantity: 2,
    purchaseDate: "2023-12-10",
    expiryDate: "2025-12-10",
    poNumber: "PO-2023-078",
    condition: "Fair",
    status: "Expiring Soon"
  },
  {
    id: "AST-004",
    name: "Forklift Toyota",
    type: "Machinery",
    property: "Factory",
    quantity: 1,
    purchaseDate: "2022-05-30",
    expiryDate: "2027-05-30",
    poNumber: "PO-2022-023",
    condition: "Good",
    status: "Active"
  }
];

export default function Assets() {
  const confirm = useConfirm();
  const isSupabase = hasSupabaseEnv;
  const [searchParams, setSearchParams] = useSearchParams();
  const creatingAsset = searchParams.get("new") === "1";
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [qrAsset, setQrAsset] = useState<any>(null);
  const [selectedAsset, setSelectedAsset] = useState<any>(null);
  const [duplicateSeed, setDuplicateSeed] = useState<any>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const access = usePermissions();
  const showAssetForm = (creatingAsset && access.can("assets", "create")) || Boolean(selectedAsset || duplicateSeed);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState(() => String(readCatalogueView()?.searchTerm || ""));
  const [filterType, setFilterType] = useState(() => String(readCatalogueView()?.filterType || "all"));
  const [filterProperty, setFilterProperty] = useState(() => String(readCatalogueView()?.filterProperty || "all"));
  const [assets, setAssets] = useState<any[]>(mockAssets);
  const [typeOptions, setTypeOptions] = useState<string[]>([]);
  const [propertyOptions, setPropertyOptions] = useState<string[]>([]);
  const [deptOptions, setDeptOptions] = useState<string[]>([]);
  const [licenseModal, setLicenseModal] = useState<{ open: boolean; info: any | null }>({ open: false, info: null });
  const navigate = useNavigate();
  const [propsById, setPropsById] = useState<Record<string, Property>>({});
  const [propsByName, setPropsByName] = useState<Record<string, Property>>({});
  const [sortBy, setSortBy] = useState(() => String(readCatalogueView()?.sortBy || "newest"));
  const [deptFilter, setDeptFilter] = useState<string[]>(() => Array.isArray(readCatalogueView()?.deptFilter) ? readCatalogueView().deptFilter : []);
  const [deptAll, setDeptAll] = useState<boolean>(() => readCatalogueView()?.deptAll !== false);
  const [accessibleProps, setAccessibleProps] = useState<Set<string>>(new Set());
  const [role, setRole] = useState<string>("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFmt, setExportFmt] = useState<'png' | 'pdf' | 'label'>('png');
  const [exportOrientation, setExportOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [labelPresetId, setLabelPresetId] = useState<string>('4x6in');
  const [labelUseCustom, setLabelUseCustom] = useState<boolean>(false);
  const [labelCustomWidth, setLabelCustomWidth] = useState<string>('4');
  const [labelCustomHeight, setLabelCustomHeight] = useState<string>('6');
  const [labelUnits, setLabelUnits] = useState<'in' | 'mm'>('in');
  const [approvalsByAsset, setApprovalsByAsset] = useState<Record<string, ApprovalRequest | undefined>>({});
  const [requestEditOpen, setRequestEditOpen] = useState(false);
  const [requestEditAsset, setRequestEditAsset] = useState<any | null>(null);
  const [approverPropIds, setApproverPropIds] = useState<Set<string>>(new Set());
  const [range, setRange] = useState<DateRange | undefined>(() => {
    const stored = readCatalogueView()?.range;
    if (!stored?.from) return undefined;
    const from = new Date(stored.from);
    const to = stored.to ? new Date(stored.to) : undefined;
    if (Number.isNaN(from.getTime())) return undefined;
    return { from, to: to && !Number.isNaN(to.getTime()) ? to : undefined };
  });
  const [allowedDepts, setAllowedDepts] = useState<string[] | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  // Bulk action scoping: restrict property assignment options for managers
  const bulkPropertyOptions = useMemo(() => {
    if (role === 'admin') return propertyOptions;
    if (role === 'manager') {
      // Only properties the manager can access
      if (accessibleProps && accessibleProps.size) {
        return propertyOptions.filter((pid) => accessibleProps.has(String(pid)));
      }
      return [] as string[];
    }
    // Users cannot assign property via bulk actions
    return [] as string[];
  }, [role, propertyOptions, accessibleProps]);

  // Ensure selected bulkProperty remains valid when options/role change
  useEffect(() => {
    if (bulkProperty && !bulkPropertyOptions.includes(bulkProperty)) setBulkProperty('');
  }, [bulkPropertyOptions]);
  // Load final-approver property ids for current user (Supabase-auth when configured)
  useEffect(() => {
    (async () => {
      try {
        if (!hasSupabaseEnv) { setApproverPropIds(new Set()); return; }
        let uid = localStorage.getItem('current_user_id') || '';
        if (!uid) {
          try {
            const raw = localStorage.getItem('auth_user');
            if (raw) {
              const parsed = JSON.parse(raw) as { id?: string; email?: string };
              uid = parsed?.id || parsed?.email || '';
            }
          } catch {}
        }
        if (!uid) { setApproverPropIds(new Set()); return; }
        const list = await listFinalApproverPropsForUser(uid);
        setApproverPropIds(new Set((list || []).map(String)));
      } catch {
        setApproverPropIds(new Set());
      }
    })();
  }, []);
  // Saved views & bulk actions
  const [savedView, setSavedView] = useState<string>(() => String(readCatalogueView()?.savedView || "all"));
  useEffect(() => {
    try {
      localStorage.setItem(CATALOGUE_VIEW_KEY, JSON.stringify({
        searchTerm,
        filterType,
        filterProperty,
        sortBy,
        deptFilter,
        deptAll,
        savedView,
        range: range?.from ? { from: range.from.toISOString(), to: range.to ? range.to.toISOString() : null } : null,
      }));
    } catch { /* ignore quota errors */ }
  }, [searchTerm, filterType, filterProperty, sortBy, deptFilter, deptAll, savedView, range]);
  const [bulkProperty, setBulkProperty] = useState<string>('');
  const [bulkCondition, setBulkCondition] = useState<string>('');
  const prefs = useTablePreferences("assets");
  const columnDefs: ColumnDef[] = [
    { key: "select", label: "Select", always: true },
    { key: "id", label: "Asset ID", always: true },
    { key: "name", label: "Name", always: true },
    { key: "type", label: "Type" },
    { key: "property", label: "Property" },
    { key: "department", label: "Department" },
    { key: "qty", label: "Quantity" },
    { key: "location", label: "Location" },
    { key: "purchaseDate", label: "Purchase Date" },
    { key: "status", label: "Status" },
    { key: "approval", label: "Approval" },
    // Admin-only column for creator
    ...(role === 'admin' ? ([{ key: 'createdBy', label: 'Created By' }] as ColumnDef[]) : []),
    { key: "description", label: "Description" },
    { key: "actions", label: "Actions", always: true },
  ];
  // Always-on columns set (cannot be hidden)
  const ALWAYS_COLS = useMemo(() => new Set(columnDefs.filter(c => c.always).map(c => c.key)), []);
  const isVisible = useCallback((key: string) => ALWAYS_COLS.has(key) || prefs.visibleCols.includes(key), [ALWAYS_COLS, prefs.visibleCols]);
  // initialize defaults for visible columns once
  useEffect(() => {
    // Only set defaults if nothing was loaded from storage
    if (!prefs.visibleCols.length) {
      const defaults = columnDefs
        .filter(c => c.always || ["type","property","department","qty","status","approval","createdBy","description","actions"].includes(c.key))
        .map(c => c.key);
      // Merge with ALWAYS_COLS to be safe
      const merged = Array.from(new Set([...
        Array.from(ALWAYS_COLS),
        ...defaults,
      ]));
      prefs.setVisibleCols(merged);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // One-time bootstrap: if user already has saved prefs but Department is missing, add it once
  useEffect(() => {
    try {
      const key = 'assets_dept_col_added_v1';
      if (prefs.visibleCols.length && !prefs.visibleCols.includes('department')) {
        const done = sessionStorage.getItem(key);
        if (!done) {
          prefs.setVisibleCols((cols) => Array.from(new Set([...cols, 'department'])));
          sessionStorage.setItem(key, '1');
        }
      }
    } catch { /* ignore */ }
  }, [prefs.visibleCols]);
  const activePropertyIds = useMemo(() => {
    const list = Object.values(propsById);
    if (!list.length) return new Set<string>();
    return new Set(list.filter(p => (p.status || '').toLowerCase() !== 'disabled').map(p => p.id));
  }, [propsById]);

  // Property options visible in filter, respecting access for non-admins
  const visiblePropertyOptions = useMemo(() => {
    const base = propertyOptions;
    if (role === 'admin') return base;
    if (accessibleProps && accessibleProps.size) {
      return base.filter(pid => accessibleProps.has(String(pid)));
    }
    return [] as string[];
  }, [propertyOptions, accessibleProps, role]);

  // Keep property filter valid when visible options change
  useEffect(() => {
    if (filterProperty !== 'all' && !visiblePropertyOptions.includes(filterProperty)) {
      setFilterProperty('all');
    }
  }, [visiblePropertyOptions]);

  useEffect(() => {
    if (!showAssetForm) {
      setFormDirty(false);
      return;
    }
    document.getElementById("app-main")?.scrollTo({ top: 0, behavior: "instant" });
  }, [showAssetForm]);

  useEffect(() => {
    if (!formDirty || !showAssetForm) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [formDirty, showAssetForm]);

  useEffect(() => {
    (async () => {
      if (isDemoMode()) { setAccessibleProps(new Set()); return; }
      const ids = await getAccessiblePropertyIdsForCurrentUser();
      setAccessibleProps(ids);
    })();
  }, []);

  useEffect(() => {
    try {
  const raw = (isDemoMode() ? (sessionStorage.getItem('demo_auth_user') || localStorage.getItem('demo_auth_user')) : null) || localStorage.getItem("auth_user");
      const r = raw ? (JSON.parse(raw).role || "") : "";
      setRole((r || "").toLowerCase());
    } catch {}
  }, []);

  // Load allowed departments for current user (Supabase-backed mapping)
  useEffect(() => {
    (async () => {
      try {
        if (isDemoMode()) { setAllowedDepts(null); return; }
        const raw = (isDemoMode() ? (sessionStorage.getItem('demo_auth_user') || localStorage.getItem('demo_auth_user')) : null) || localStorage.getItem('auth_user');
        const user = raw ? JSON.parse(raw) : null;
        if (user?.id) {
          const depts = await listUserDepartmentAccess(user.id);
          setAllowedDepts(Array.isArray(depts) ? depts : []);
        } else {
          setAllowedDepts(null);
        }
      } catch { setAllowedDepts(null); }
    })();
  }, []);

  const canEditPage = access.can("assets", "edit");
  // Simple UI loading flag
  const [loadingUI, setLoadingUI] = useState(true);

  const fetchAssets = useCallback(async () => {
    if (!isSupabase || isDemoMode()) return;
    try {
      const data = await listAssets();
      setAssets(data as any);
      setLoadError(null);
      setLoadingUI(false);
    } catch (e: any) {
      console.error(e);
      setLoadError(e?.message || "The catalogue could not be loaded.");
      setLoadingUI(false);
    }
  }, [isSupabase]);

  // Load from Supabase when configured
  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  // Load dynamic filter options
  useEffect(() => {
    (async () => {
      try {
        if (isSupabase && !isDemoMode()) {
          const [props, types, depts] = await Promise.all([
            listProperties().catch(() => [] as any[]),
            listItemTypes().catch(() => [] as any[]),
            listDepartments().catch(() => [] as any[]),
          ]);
          if (props?.length) {
            const active = props.filter((p: any) => (p.status || '').toLowerCase() !== 'disabled');
            setPropertyOptions(active.map((p: any) => p.id)); // use codes/ids
            setPropsById(Object.fromEntries(props.map((p: any) => [p.id, p])));
            setPropsByName(Object.fromEntries(props.map((p: any) => [p.name, p])));
          }
          if (types?.length) setTypeOptions(types.map((t: any) => t.name));
          if (depts?.length) {
            const names = Array.from(new Set((depts as any[]).map((d: any) => (d.name || '').toString()).filter(Boolean))).sort((a,b)=>a.localeCompare(b));
            if (names.length) setDeptOptions(names);
          }
        }
      } catch (e) {
        console.error(e);
      }
    })();
  }, [isSupabase]);

  // Fallback options from current assets
  useEffect(() => {
    if (!propertyOptions.length) {
      const props = Array.from(new Set(assets.map(a => a.property))).filter(Boolean) as string[];
      const filtered = activePropertyIds.size ? props.filter(id => activePropertyIds.has(id)) : props;
      if (filtered.length) setPropertyOptions(filtered);
    }
    if (!typeOptions.length) {
      const types = Array.from(new Set(assets.map(a => a.type))).filter(Boolean) as string[];
      if (types.length) setTypeOptions(types);
    }
    // derive department options from assets when not set
    if (!deptOptions.length) {
      const depts = Array.from(new Set(assets.map(a => (a.department || '').toString()).filter(Boolean)));
      if (depts.length) setDeptOptions(depts);
    }
  }, [assets]);

  // Visible department options respecting allowedDepts for non-admins
  const visibleDeptOptions = useMemo(() => {
    // Departments actually present in the current assets dataset
    const inUse = Array.from(new Set(assets.map(a => (a.department || '').toString()).filter(Boolean)));
    // Start from backend-provided list if any, else from in-use set
    let base = (deptOptions && deptOptions.length ? Array.from(new Set(deptOptions)) : inUse)
      // Show only departments that have at least one asset
      .filter(d => inUse.includes(d))
      .sort((a,b)=>a.localeCompare(b));
    // Restrict to allowed for non-admins
    const lowerAllowed = (role !== 'admin' && Array.isArray(allowedDepts) && allowedDepts.length)
      ? new Set(allowedDepts.map(d => d.toLowerCase()))
      : null;
    base = lowerAllowed ? base.filter(d => lowerAllowed.has(d.toLowerCase())) : base;
    return base;
  }, [deptOptions, allowedDepts, role, assets]);

  // Keep "All" selected by default and sync when options change
  useEffect(() => {
    if (deptAll) {
      // ensure all visible options are selected
      if (visibleDeptOptions.length) {
        const allSelected = deptFilter.length === visibleDeptOptions.length && visibleDeptOptions.every(d => deptFilter.includes(d));
        if (!allSelected) setDeptFilter(visibleDeptOptions);
      } else if (deptFilter.length) {
        setDeptFilter([]);
      }
    } else if (deptFilter.length) {
      // prune selections that no longer exist
      const pruned = deptFilter.filter(d => visibleDeptOptions.includes(d));
      if (pruned.length !== deptFilter.length) setDeptFilter(pruned);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleDeptOptions, deptAll]);

  // Load pending approvals per asset for indicator
  useEffect(() => {
    (async () => {
      try {
        const list = await listApprovals();
        const pending = list
          .filter(a => a.status === 'pending_manager' || a.status === 'pending_admin')
          .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
        const map: Record<string, ApprovalRequest> = {} as any;
        for (const a of pending) { if (!map[a.assetId]) map[a.assetId] = a; }
        setApprovalsByAsset(map);
      } catch {
        // ignore
      }
    })();
  }, [assets.length]);

  // Asset scope for stats: restrict to accessible properties for non-admins
  const scopedAssets = useMemo(() => {
    const isAdmin = (role || '').toLowerCase() === 'admin';
    if (isAdmin) return assets;
    if (accessibleProps && accessibleProps.size) {
      return assets.filter(a => accessibleProps.has(String((a as any).property_id || (a as any).property)));
    }
    return assets;
  }, [assets, accessibleProps, role]);

  // Stats source: apply selected Property filter to the scoped assets so cards reflect chosen properties
  const statsAssets = useMemo(() => {
    if (!scopedAssets.length) return scopedAssets;
    if (filterProperty === 'all') return scopedAssets;
    const needle = String(filterProperty || '').toLowerCase();
    return scopedAssets.filter((a: any) => {
      const pid = String(a?.property_id || a?.property || '').toLowerCase();
      return pid === needle;
    });
  }, [scopedAssets, filterProperty]);

  // Apply filters to assets and sort for display
  const filteredAssets = assets.filter(asset => {
    // hide assets tied to disabled properties if we know properties
    if (activePropertyIds.size && asset.property && !activePropertyIds.has(asset.property)) return false;
  // enforce user access if any set exists (skip in demo to keep sample data visible)
  if (!isDemoMode() && accessibleProps.size && !(accessibleProps.has(String(asset.property_id || asset.property)))) return false;
    const matchesSearch = asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         asset.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || (asset.type || "").toLowerCase() === filterType.toLowerCase();
    const matchesProperty = filterProperty === "all" || (asset.property || "").toLowerCase() === filterProperty.toLowerCase();
    // Department multi-select filter
    const matchesDepartment = deptAll || deptFilter.map(d => d.toLowerCase()).includes((asset.department || '').toString().toLowerCase());
    // Date range filter: use purchaseDate when available, else fallback to created_at
    const toStartOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const toEndOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
    let matchesDate = true;
    if (range?.from) {
      const start = toStartOfDay(range.from);
      const end = toEndOfDay(range.to ?? range.from);
      const dateStr: string | undefined = (asset.purchaseDate as any) || (asset.created_at as any);
      if (dateStr) {
        const t = new Date(dateStr).getTime();
        matchesDate = t >= start.getTime() && t <= end.getTime();
      } else {
        matchesDate = false;
      }
    }
    // Saved views filter
    let matchesSaved = true;
    if (savedView === 'expiring-30' || savedView === 'expiring-90') {
      const days = savedView === 'expiring-30' ? 30 : 90;
      if (asset.expiryDate) {
        const now = new Date();
        const limit = new Date();
        limit.setDate(limit.getDate() + days);
        const exp = new Date(asset.expiryDate);
        matchesSaved = exp >= now && exp <= limit;
      } else {
        matchesSaved = false;
      }
    } else if (savedView === 'needing-audit') {
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
      const pd = asset.purchaseDate ? new Date(asset.purchaseDate) : null;
      matchesSaved = !!(pd && pd < oneYearAgo && String(asset.status || '').toLowerCase().includes('active'));
    }
  
    return matchesSearch && matchesType && matchesProperty && matchesDepartment && matchesDate && matchesSaved;
  });

  const sortedAssets = [...filteredAssets].sort((a, b) => {
    // Local natural ID comparator to avoid dependency ordering issues
    const localCompareById = (x: any, y: any) => {
      const parse = (id: string): { prefix: string; num: number } | null => {
        const m = String(id).match(/^(.*?)(\d+)$/);
        if (!m) return null;
        return { prefix: m[1], num: Number(m[2]) };
      };
      const pa = parse(String(x.id));
      const pb = parse(String(y.id));
      if (pa && pb) {
        const prefCmp = pa.prefix.localeCompare(pb.prefix);
        if (prefCmp !== 0) return prefCmp;
        return pa.num - pb.num;
      }
      return String(x.id).localeCompare(String(y.id));
    };
    switch (sortBy) {
      case "id-asc": return localCompareById(a, b);
      case "id-desc": return -localCompareById(a, b);
      case "name": return (a.name || "").localeCompare(b.name || "");
      case "qty": return (b.quantity || 0) - (a.quantity || 0);
      case "department": {
        const da = (a.department || "").toString();
        const db = (b.department || "").toString();
        const cmp = da.localeCompare(db);
        return cmp !== 0 ? cmp : localCompareById(a, b);
      }
      case "newest":
      default: {
        const at = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bt = b.created_at ? new Date(b.created_at).getTime() : 0;
        const dt = bt - at;
        if (dt !== 0) return dt;
        // tie-break by natural id to keep units close when created_at is equal/empty
        return localCompareById(a, b);
      }
    }
  });

  // Group visible, sorted assets by (propertyId, name, type, department) for aggregated display
  const groupedRows = useMemo(() => {
    const keyOf = (a: any) => {
      const pid = String(a.property_id || a.property || '').toLowerCase();
      return [
        pid,
        String(a.name || '').toLowerCase(),
        String(a.type || '').toLowerCase(),
        String(a.department || '').toLowerCase(),
      ].join('||');
    };
    const map = new Map<string, { key: string; members: any[]; rep: any; totalQty: number }>();
    for (const a of sortedAssets) {
      const k = keyOf(a);
      const g = map.get(k);
      if (g) {
        g.members.push(a);
        g.totalQty += Number(a.quantity || 0) || 0;
      } else {
        map.set(k, { key: k, members: [a], rep: a, totalQty: Number(a.quantity || 0) || 0 });
      }
    }
    return Array.from(map.values());
  }, [sortedAssets]);

  const pageCount = Math.max(1, Math.ceil(groupedRows.length / GROUPS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * GROUPS_PER_PAGE;
  const pageGroups = groupedRows.slice(pageStart, pageStart + GROUPS_PER_PAGE);
  const pageMembers = pageGroups.flatMap((group) => group.members);
  const selectedOnPage = pageMembers.filter((asset) => selectedIds.has(asset.id)).length;

  useEffect(() => {
    setPage(1);
  }, [searchTerm, filterType, filterProperty, sortBy, deptFilter, deptAll, savedView, range]);

  useEffect(() => {
    setPage((previous) => Math.min(previous, pageCount));
  }, [pageCount]);

  const assetHighlights = useMemo(() => {
    const total = statsAssets.length;
    const active = statsAssets.filter((a: any) => String(a.status).toLowerCase() === 'active').length;
    const expiringSoon = statsAssets.filter((a: any) => String(a.status).toLowerCase() === 'expiring soon').length;
    const quantity = statsAssets.reduce((sum, asset) => sum + Number((asset as any).quantity || 0), 0);

    return [
      {
        key: 'total',
        title: 'Total Assets',
        icon: Package,
        value: total.toLocaleString(),
        caption: 'Assets currently in view',
        iconClassName: 'text-primary h-4 w-4',
      },
      {
        key: 'active',
        title: 'Active Assets',
        icon: ShieldCheck,
        value: active.toLocaleString(),
        caption: 'In service today',
        iconClassName: 'text-primary h-4 w-4',
        valueClassName: active ? 'text-foreground' : undefined,
      },
      {
        key: 'expiring',
        title: 'Expiring Soon',
        icon: AlertTriangle,
        value: expiringSoon.toLocaleString(),
        caption: 'Due within 30 days',
        iconClassName: 'text-primary h-4 w-4',
        valueClassName: expiringSoon ? 'text-foreground' : undefined,
      },
      {
        key: 'quantity',
        title: 'Total Quantity',
        icon: Calendar,
        value: quantity.toLocaleString(),
        caption: 'Units across tracked assets',
        iconClassName: 'text-primary h-4 w-4',
      },
    ];
  }, [statsAssets]);



  // Helpers for ID generation and display
  const typePrefix = (t: string) => {
    const key = (t || "").toLowerCase();
    if (key.startsWith("elec")) return "ET"; // Electronics
    if (key.startsWith("furn")) return "FR"; // Furniture
    if (key.startsWith("mach")) return "MC"; // Machinery
    if (key.startsWith("veh")) return "VH"; // Vehicles
    if (key.startsWith("office")) return "OS"; // Office Supplies
    return (t?.slice(0,2) || "AS").toUpperCase();
  };

  const nextSequence = (existing: any[], prefix: string) => {
    const seqs = existing
      .map(a => a.id)
      .filter((id: string) => typeof id === 'string' && id.startsWith(prefix))
      .map((id: string) => Number(id.slice(prefix.length)) || 0);
    const max = seqs.length ? Math.max(...seqs) : 0;
    return max + 1;
  };

  const displayPropertyCode = (val: string) => {
    if (propsById[val]) return val; // already a code
    const p = propsByName[val];
    return p ? p.id : val;
  };

  const propertyDisplayName = (val: string) => {
    if (propsById[val]) return propsById[val].name || val;
    const p = propsByName[val];
    return p ? p.name : val;
  };

  // Sanitize a code by removing non-alphanumeric and uppercasing
  const sanitizeCode = (s: string) => (s || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();

  const toISODate = (value: any): string | null => {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.toISOString().slice(0, 10);
  };

  const handleAddAsset = async (assetData: any): Promise<boolean> => {
    const canCreate = access.can("assets", selectedAsset ? "edit" : "create");
    if (!canCreate) {
      toast.error("You don't have permission to create assets");
      return false;
    }
    // Department enforcement: if user has an allowed department list (from mapping), selected must be in list (non-admin)
    try {
      const raw = (isDemoMode() ? (sessionStorage.getItem('demo_auth_user') || localStorage.getItem('demo_auth_user')) : null) || localStorage.getItem('auth_user');
      const user = raw ? JSON.parse(raw) : null;
      const role = (user?.role || '').toLowerCase();
      const effectiveAllowed = (allowedDepts && allowedDepts.length) ? allowedDepts : (user?.department ? [user.department] : []);
      if (role !== 'admin' && Array.isArray(effectiveAllowed) && effectiveAllowed.length > 0) {
        const sel = (assetData.department || user?.department || '').toString().toLowerCase();
        const ok = effectiveAllowed.map((d) => d.toLowerCase()).includes(sel);
        if (!ok) { toast.error('You are not allowed to create assets for this department'); return false; }
      }
    } catch {}
    try {
      // Perform license pre-check BEFORE any create/update action (both Supabase & local)
      const propertyCodeRaw = assetData.property; // property id/code from select
      try {
        const increment = selectedAsset ? 0 : Math.max(1, Number(assetData.quantity) || 1);
        const check = await checkLicenseBeforeCreate(propertyCodeRaw, increment);
        if (!check.ok) {
          setLicenseModal({ open: true, info: { ...check, propertyId: propertyCodeRaw, message: check.message || 'License Exceeded' } });
          return false; // Block creation
        }
      } catch (e:any) {
        // If license call itself fails in a license-specific way, surface modal; else allow (fail-open)
        if (/license/i.test(String(e?.message||''))) {
          setLicenseModal({ open: true, info: { reason: 'GLOBAL_LIMIT', message: e.message } });
          return false;
        }
      }
    const amcEnabled = Boolean(assetData.amcEnabled);
    const amcStartDate = amcEnabled ? toISODate(assetData.amcStartDate) : null;
    const amcEndDate = amcEnabled ? toISODate(assetData.amcEndDate) : null;

    if (isSupabase) {
      const propertyCodeRaw = assetData.property; // Select provides property id/code
      const prefix = typePrefix(assetData.itemType) + sanitizeCode(propertyCodeRaw);
        const quantity = Math.max(1, Number(assetData.quantity) || 1);
        const baseSeq = nextSequence(assets, prefix);
        const ids = selectedAsset ? [selectedAsset.id] : Array.from({ length: quantity }, (_, i) => `${prefix}${String(baseSeq + i).padStart(4,'0')}`);
        const common: Omit<SbAsset,'id'> = {
          name: assetData.itemName,
          type: assetData.itemType,
          property: propertyCodeRaw,
          property_id: propertyCodeRaw as any,
          department: (() => { try { const raw = (isDemoMode() ? (sessionStorage.getItem('demo_auth_user') || localStorage.getItem('demo_auth_user')) : null) || localStorage.getItem('auth_user'); const user = raw ? JSON.parse(raw) : null; return assetData.department || user?.department || null; } catch { return assetData.department || null; } })(),
          quantity: selectedAsset ? Number(assetData.quantity || 1) : 1,
          purchaseDate: toISODate(assetData.purchaseDate),
          expiryDate: toISODate(assetData.expiryDate),
          poNumber: assetData.poNumber || null,
          condition: assetData.condition || null,
          status: selectedAsset?.status || 'Active',
          location: assetData.location || null,
          description: assetData.description || null,
          serialNumber: assetData.serialNumber || null,
          amcEnabled,
          amcStartDate,
          amcEndDate,
        } as any;
        if (selectedAsset) {
          const id = ids[0];
          await updateAsset(id, { ...common, id } as any);
          await logActivity("asset_updated", `Asset ${id} (${common.name}) updated at ${propertyCodeRaw}`);
        } else {
          if (!selectedAsset) {
            for (const id of ids) {
              await createAsset({ ...common, id } as any);
            }
          }
          await logActivity("asset_created", `Assets created: ${ids.join(", ")}`);
        }
        const data = await listAssets();
        setAssets(data as any);
    // Defer success toast to AssetForm (it toasts when we return true)
    } else {
        toast.info("Supabase not configured; using local data only");
  const propertyCode = sanitizeCode(assetData.property);
  const prefix = typePrefix(assetData.itemType) + propertyCode;
        const quantity = Math.max(1, Number(assetData.quantity) || 1);
        const baseSeq = nextSequence(assets, prefix);
        const ids = Array.from({ length: quantity }, (_, i) => `${prefix}${String(baseSeq + i).padStart(4,'0')}`);
        setAssets((prev) => ([
          ...prev,
          ...ids.map((id) => ({
            id,
            name: assetData.itemName,
            type: assetData.itemType,
            property: propertyCode,
            department: assetData.department || null,
            quantity: 1,
            purchaseDate: assetData.purchaseDate || null,
            expiryDate: assetData.expiryDate || null,
            poNumber: assetData.poNumber || null,
            condition: assetData.condition || null,
            location: assetData.location || null,
            description: assetData.description || null,
            serialNumber: assetData.serialNumber || null,
            status: 'Active',
            amcEnabled,
            amcStartDate,
            amcEndDate,
          }))
        ]));
        await logActivity("asset_created", `Asset ${assetData.itemName} created (local)`, "Local");
      }
      resetAssetForm();
      return true;
    } catch (e: any) {
      console.error(e);
      const msg = (e?.message || '').toString();
      if (/row-level security|permission|not allowed|policy/i.test(msg)) {
        toast.error("You don't have permission to create assets for this department");
      } else {
        toast.error(msg || "Failed to save asset");
      }
      return false;
    }
  };

  const mapAssetToForm = (asset: any, asCopy = false) => ({
    itemName: asCopy ? `${asset.name || "Asset"} copy` : (asset.name ?? ""),
    itemType: asset.type ?? "",
    property: asset.property ?? "",
    department: asset.department ?? "",
    quantity: asset.quantity ?? 1,
    purchaseDate: asset.purchaseDate ? new Date(asset.purchaseDate) : undefined,
    expiryDate: asset.expiryDate ? new Date(asset.expiryDate) : undefined,
    poNumber: asset.poNumber ?? "",
    condition: asset.condition ?? "",
    location: asset.location ?? "",
    description: asset.description ?? "",
    serialNumber: asCopy ? "" : (asset.serialNumber ?? ""),
    amcEnabled: Boolean(asset.amcEnabled),
    amcStartDate: asset.amcStartDate ? new Date(asset.amcStartDate) : undefined,
    amcEndDate: asset.amcEndDate ? new Date(asset.amcEndDate) : undefined,
  });

  const initialFormData = useMemo(() => {
    if (selectedAsset) return mapAssetToForm(selectedAsset);
    if (duplicateSeed) return duplicateSeed;
    return undefined;
  }, [selectedAsset, duplicateSeed]);

  const visibleExportRows = () => sortedAssets.map((a) => ({
    id: a.id,
    name: a.name || "",
    type: a.type || "",
    property: propsById[a.property]?.name || a.property || "",
    department: a.department || "",
    quantity: a.quantity ?? "",
    status: a.status || "",
    location: a.location || "",
    serialNumber: a.serialNumber || "",
    purchaseDate: a.purchaseDate || "",
    expiryDate: a.expiryDate || "",
  }));

  if ((loadingUI && isSupabase && !isDemoMode()) || (creatingAsset && access.isLoading)) {
    return <PageSkeleton />;
  }

  const handleDuplicateAsset = (asset: any) => {
    if (!access.can("assets", "create")) return;
    setSelectedAsset(null);
    setDuplicateSeed(mapAssetToForm(asset, true));
  };

  const handleEditAsset = (asset: any) => {
    if (!canEditPage) return;
    setSelectedAsset(asset);
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!access.can("assets", "delete")) return;
    const ok = await confirm({ title: `Delete ${assetId}?`, description: "This permanently removes the asset. This action cannot be undone.", confirmLabel: "Delete asset" });
    if (!ok) return;
    try {
      if (hasSupabaseEnv) {
        await sbDeleteAsset(assetId);
        setAssets((prev) => prev.filter(a => a.id !== assetId));
        toast.success(`Asset ${assetId} deleted`);
  await logActivity("asset_deleted", `Asset ${assetId} deleted`);
      } else {
        setAssets((prev) => prev.filter(a => a.id !== assetId));
        toast.info("Supabase not configured; deleted locally only");
  await logActivity("asset_deleted", `Asset ${assetId} deleted (local)`, "Local");
      }
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || "Failed to delete asset");
    }
  };

  const handleDeleteGroup = async (assetsToDelete: any[]) => {
    if (!access.can("assets", "delete")) return;
    const count = assetsToDelete.length;
    const ok = await confirm({ title: `Delete ${count} assets?`, description: "This permanently removes the selected assets. This action cannot be undone.", confirmLabel: "Delete assets" });
    if (!ok) return;

    try {
      if (hasSupabaseEnv) {
        await Promise.all(assetsToDelete.map(a => sbDeleteAsset(a.id)));
        const ids = new Set(assetsToDelete.map(a => a.id));
        setAssets((prev) => prev.filter(a => !ids.has(a.id)));
        toast.success(`${count} assets deleted`);
        await logActivity("asset_deleted", `${count} assets deleted`);
      } else {
        const ids = new Set(assetsToDelete.map(a => a.id));
        setAssets((prev) => prev.filter(a => !ids.has(a.id)));
        toast.info("Supabase not configured; deleted locally only");
        await logActivity("asset_deleted", `${count} assets deleted (local)`, "Local");
      }
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || "Failed to delete assets");
    }
  };

  const handleGenerateQR = (asset: any) => {
    if (!access.can("qrcodes", "create")) { toast.error("QR create permission required"); return; }
    // Always generate a QR for the selected asset without splitting its quantity into multiple asset records
    const qty = Number(asset.quantity) || 1;
    if (qty > 1) {
      toast.info(`Generating a single QR for this item (quantity: ${qty}).`);
    }
    setQrAsset(asset);
  };

  // Resolve property id for an asset (supports demo where only name is present)
  const getAssetPropertyId = (a: any): string => {
    const pid = a?.property_id ? String(a.property_id) : '';
    if (pid) return pid;
    const name = String(a?.property || '');
    const by = propsByName[name];
    return by?.id ? String(by.id) : name;
  };
  // Utility to parse prefix + numeric suffix from an asset id (e.g., AST-001 -> prefix 'AST-', num 1, width 3)
  const parseId = (id: string): { prefix: string; num: number; width: number } | null => {
    const m = String(id).match(/^(.*?)(\d+)$/);
    if (!m) return null;
    return { prefix: m[1], num: Number(m[2]), width: m[2].length };
  };

  const pad = (n: number, width: number) => String(n).padStart(width, '0');

  // Split an asset with quantity>1 into N separate asset rows with distinct IDs (DB or local)
  const splitAssetIntoUnits = async (asset: any): Promise<any[]> => {
    const qty = Number(asset.quantity) || 1;
    if (qty <= 1) return [asset];
    const currentIds = new Set<string>(assets.map(a => String(a.id)));
    const parsed = parseId(asset.id);
    const created: any[] = [];
    const baseList: { id: string; copyOf: any }[] = [];
    // Keep existing id as unit #1
    baseList.push({ id: asset.id, copyOf: asset });
    // Determine additional ids
    if (parsed) {
      let n = parsed.num;
      for (let i = 1; i < qty; i++) {
        // find next available numeric id
        do { n += 1; } while (currentIds.has(parsed.prefix + pad(n, parsed.width)));
        baseList.push({ id: parsed.prefix + pad(n, parsed.width), copyOf: asset });
        currentIds.add(parsed.prefix + pad(n, parsed.width));
      }
    } else {
      // Fallback to type+property based prefix
  const propertyCode = sanitizeCode(String(asset.property || ''));
  const prefix = typePrefix(asset.type || '') + propertyCode;
      let start = nextSequence(assets, prefix);
      for (let i = 1; i < qty; i++) {
        const id = `${prefix}${String(start++).padStart(4,'0')}`;
        if (currentIds.has(id)) { i--; continue; }
        baseList.push({ id, copyOf: asset });
        currentIds.add(id);
      }
    }

  if (hasSupabaseEnv) {
      // Update existing asset to quantity=1
      try { await updateAsset(asset.id, { quantity: 1 } as any); } catch {}
      // Create remaining units (skip the first which is existing id)
      for (let i = 1; i < baseList.length; i++) {
        const id = baseList[i].id;
        const copy = baseList[i].copyOf;
        await createAsset({
          id,
          name: copy.name,
          type: copy.type,
          property: copy.property,
          property_id: copy.property_id ?? (copy.property as any),
          quantity: 1,
          purchaseDate: copy.purchaseDate ?? null,
          expiryDate: copy.expiryDate ?? null,
          poNumber: copy.poNumber ?? null,
          condition: copy.condition ?? null,
          status: copy.status || 'Active',
          location: copy.location ?? null,
          description: copy.description ?? null,
          serialNumber: copy.serialNumber ?? null,
          amcEnabled: Boolean(copy.amcEnabled),
          amcStartDate: copy.amcStartDate ?? null,
          amcEndDate: copy.amcEndDate ?? null,
        } as any);
      }
  // Refresh list from DB and return only the unit assets we created/updated
  const unitIds = baseList.map(b => b.id);
  const fresh = await listAssets().catch(() => [] as any[]);
  setAssets(fresh as any[]);
  try { setSortBy('id-asc'); } catch {}
  return (fresh as any[]).filter((a: any) => unitIds.includes(String(a.id)));
    } else {
      // Local only: mutate state
  setAssets(prev => {
        const updated = prev.map(a => a.id === asset.id ? { ...a, quantity: 1 } : a);
        for (let i = 1; i < baseList.length; i++) {
          const id = baseList[i].id;
          updated.push({ ...asset, id, quantity: 1 });
        }
        return updated;
      });
  try { setSortBy('id-asc'); } catch {}
      return baseList.map(b => ({ ...asset, id: b.id, quantity: 1 }));
    }
  };

  const getStatusBadge = (status: string) => <StatusChip status={status} />;

  // Natural ID comparator to keep IDs like AST-001, AST-002 adjacent
  const compareById = (a: any, b: any) => {
    const pa = parseId(String(a.id));
    const pb = parseId(String(b.id));
    if (pa && pb) {
      const prefCmp = pa.prefix.localeCompare(pb.prefix);
      if (prefCmp !== 0) return prefCmp;
      return pa.num - pb.num;
    }
    return String(a.id).localeCompare(String(b.id));
  };

  





  const clearCatalogueFilters = () => {
    setSearchTerm("");
    setFilterType("all");
    setFilterProperty("all");
    setDeptFilter([]);
    setDeptAll(true);
    setSavedView("all");
    setSortBy("newest");
    setRange(undefined);
  };
  const catalogueChips: FilterChip[] = [
    searchTerm ? { id: "search", label: `Search: ${searchTerm}`, onRemove: () => setSearchTerm("") } : null,
    filterType !== "all" ? { id: "type", label: `Type: ${filterType}`, onRemove: () => setFilterType("all") } : null,
    filterProperty !== "all" ? { id: "property", label: `Property: ${filterProperty}`, onRemove: () => setFilterProperty("all") } : null,
    !deptAll ? { id: "dept", label: `Departments: ${deptFilter.length}`, onRemove: () => { setDeptFilter([]); setDeptAll(true); } } : null,
    savedView !== "all" ? { id: "view", label: `View: ${savedView.replace(/-/g, " ")}`, onRemove: () => setSavedView("all") } : null,
    sortBy !== "newest" ? { id: "sort", label: `Sort: ${sortBy}`, onRemove: () => setSortBy("newest") } : null,
    range?.from ? { id: "range", label: "Date range", onRemove: () => setRange(undefined) } : null,
  ].filter(Boolean) as FilterChip[];
  const catalogueHasFilters = catalogueChips.length > 0;

  const openNewAsset = () => {
    if (!access.can("assets", "create")) return;
    const params = new URLSearchParams(searchParams);
    params.set("new", "1");
    setSearchParams(params);
  };

  const resetAssetForm = () => {
    setSelectedAsset(null);
    setDuplicateSeed(null);
    setFormDirty(false);
    if (creatingAsset) {
      const params = new URLSearchParams(searchParams);
      params.delete("new");
      setSearchParams(params, { replace: true });
    }
  };

  const closeAssetForm = async () => {
    if (formDirty) {
      const ok = await confirm({
        title: "Discard unsaved changes?",
        description: "This asset form has details that have not been saved.",
        confirmLabel: "Discard",
      });
      if (!ok) return;
    }
    resetAssetForm();
  };

  return (
    <div className="space-y-8 pb-10">
        <LicenseExceedModal
          open={licenseModal.open}
          info={licenseModal.info}
          onClose={() => setLicenseModal({ open: false, info: null })}
          onCreateTicket={(info) => {
            try {
              const draft = {
                type: 'license-upgrade',
                createdAt: new Date().toISOString(),
                reason: info.reason,
                propertyId: info.propertyId || null,
                globalUsage: info.globalUsage ?? null,
                globalLimit: info.globalLimit ?? null,
                propertyUsage: info.propertyUsage ?? null,
                propertyLimit: info.propertyLimit ?? null,
                message: info.message,
              };
              localStorage.setItem('ticket_draft_license_upgrade', JSON.stringify(draft));
              toast.info('Draft upgrade ticket created');
              setLicenseModal({ open: false, info: null });
              navigate('/tickets?draft=license-upgrade');
            } catch(e:any) {
              toast.error(e?.message || 'Failed to create draft ticket');
            }
          }}
        />

        <Dialog open={Boolean(qrAsset)} onOpenChange={(open) => { if (!open) setQrAsset(null); }}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Generate QR Code</DialogTitle>
              <DialogDescription>
                Generate a QR code for {qrAsset?.name} ({qrAsset?.id})
              </DialogDescription>
            </DialogHeader>
            {qrAsset && (
              <QRCodeGenerator
                assetId={qrAsset.id}
                assetName={qrAsset.name}
                propertyName={qrAsset.property}
                onGenerated={(qrCodeUrl) => {
                  console.log("QR Code generated:", qrCodeUrl);
                  toast.success("QR Code generated");
                  // Persist QR code record and log activity
                  (async () => {
                    try {
                      const id = `QR-${Math.floor(Math.random()*900+100)}`;
                      const payload: SbQRCode = {
                        id,
                        assetId: qrAsset.id,
                        property: qrAsset.property,
                        generatedDate: new Date().toISOString().slice(0,10),
                        status: "Generated",
                        printed: false,
                        imageUrl: qrCodeUrl,
                      } as any;
                      if (hasSupabaseEnv) {
                        await createQRCode(payload);
                      }
                      await logActivity("qr_generated", `QR generated for ${qrAsset.name} (${qrAsset.id})`);
                    } catch (e) {
                      console.error(e);
                    }
                  })();
                }}
              />
            )}
          </DialogContent>
        </Dialog>
        {showAssetForm ? (
          <section aria-labelledby="asset-editor-title" className="mx-auto max-w-6xl space-y-5">
            <header className="flex items-center justify-between gap-3">
              <div>
                <h1 id="asset-editor-title" className="heading-xl">
                  {selectedAsset ? "Edit Asset" : duplicateSeed ? "Duplicate Asset" : "Add New Asset"}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">Fields marked * are required.</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!selectedAsset && access.can("asset_import") && (
                  <Button variant="outline" onClick={() => setShowBulkImport(true)} aria-label="Bulk Import" className="px-3 sm:px-4">
                    <Upload aria-hidden />
                    <span className="hidden sm:inline">Bulk Import</span>
                  </Button>
                )}
                <Button variant="outline" size="icon" aria-label="Close asset form" onClick={closeAssetForm}>
                  <X aria-hidden />
                </Button>
              </div>
            </header>
            <AssetForm
              key={selectedAsset?.id || (duplicateSeed ? "duplicate" : "new")}
              onSubmit={handleAddAsset}
              onDirtyChange={setFormDirty}
              initialData={initialFormData}
              onCancel={closeAssetForm}
              submitLabel={selectedAsset ? "Update Asset" : "Save Asset"}
            />
          </section>
        ) : (
          <Fragment>
        {/* Header with breadcrumbs */}
        <Breadcrumbs items={[{ label: "Dashboard", to: "/" }, { label: "Assets" }]} />
        
        {/* Hero Section */}
        <div className="page-intro">
          <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="max-w-3xl space-y-4">
              <h1 className="heading-xl text-foreground">
                Asset Management
              </h1>
              <p className="text-lg text-muted-foreground">
                Track and manage all your organization's assets
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="outline" size="sm" onClick={() => { const rows = visibleExportRows(); if (!rows.length) { toast.info("Nothing to export"); return; } downloadCsv(`assets-${new Date().toISOString().slice(0,10)}`, rows, "assets"); }}>
                <Download className="h-4 w-4" /> CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => { const rows = visibleExportRows(); if (!rows.length) { toast.info("Nothing to print"); return; } printRows("Assets", rows, "assets"); }}>
                <Printer className="h-4 w-4" /> Print
              </Button>
              <Button variant="outline" size="sm" onClick={() => { const rows = visibleExportRows(); if (!rows.length) { toast.info("Nothing to export"); return; } downloadSimplePdf("Assets", rows, "assets"); toast.info("Choose Save as PDF in the print dialog"); }}>
                <FileText className="h-4 w-4" /> Print / Save as PDF
              </Button>
              <ColumnChooser
                columns={columnDefs}
                visible={prefs.visibleCols}
                onChange={prefs.setVisibleCols}
              />
              <Button aria-label="Add Asset" onClick={openNewAsset} disabled={!access.can("assets", "create")}>
                <Plus />
                Add Asset
              </Button>
            </div>
          </div>
          {/* Decorative background element */}
          <div className="absolute hidden dark:block right-0 top-0 -z-10 h-full w-1/3 bg-gradient-to-l from-primary/5 to-transparent" />
        </div>

        <div className="cq-stats grid grid-cols-1 gap-3 sm:gap-4">
          {assetHighlights.map((item) => (
            <MetricCard
              key={item.key}
              icon={item.icon}
              title={item.title}
              value={item.value}
              caption={item.caption}
              iconClassName={item.iconClassName}
              valueClassName={item.valueClassName}
            />
          ))}
        </div>

        {/* Filters and Search */}
        <Card className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">
          <CardHeader className="space-y-1 border-b border-border/60 bg-muted/30 px-6 py-5">
            <div className="flex items-center gap-2">
              <div>
                <CardTitle className="text-lg font-semibold">Asset Inventory</CardTitle>
                <CardDescription>Search, segment, and sort your asset catalogue</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 p-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:flex-wrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search assets by name or ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-background"
                />
              </div>
              
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-full md:w-48 bg-background">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {typeOptions.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={filterProperty} onValueChange={setFilterProperty}>
                <SelectTrigger className="w-full md:w-48 bg-background">
                  <SelectValue placeholder="Filter by property" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Properties</SelectItem>
                  {visiblePropertyOptions.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Department multi-select filter */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full md:w-56 justify-between">
                    <span>Departments{deptAll ? ' (All)' : (deptFilter.length ? ` (${deptFilter.length})` : '')}</span>
                    <ArrowUpDown className="ml-2 h-4 w-4 opacity-60" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 max-h-64 overflow-auto">
                  {/* All toggle */}
                  <DropdownMenuCheckboxItem
                    checked={deptAll}
                    onCheckedChange={(checked) => {
                      const on = !!checked;
                      setDeptAll(on);
                      if (on) {
                        // Selecting "All" selects every visible department
                        setDeptFilter(visibleDeptOptions);
                      } else {
                        // Unselecting "All" should clear every selection
                        setDeptFilter([]);
                      }
                    }}
                  >
                    All Departments
                  </DropdownMenuCheckboxItem>
                  {/* Build options, restricting to allowedDepts for non-admins if present */}
                  {visibleDeptOptions.length === 0 ? (
                    <div className="px-2 py-1 text-xs text-muted-foreground">No departments</div>
                  ) : (
                    visibleDeptOptions.map((d) => (
                      <DropdownMenuCheckboxItem
                        key={d}
                        checked={deptAll || deptFilter.includes(d)}
                        onCheckedChange={(checked) => {
                          setDeptAll(false);
                          setDeptFilter((prev) => {
                            const set = new Set(prev);
                            if (checked) set.add(d); else set.delete(d);
                            // Do not auto-toggle "All" when all are selected; keep explicit user control
                            return Array.from(set);
                          });
                        }}
                      >
                        {d}
                      </DropdownMenuCheckboxItem>
                    ))
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest</SelectItem>
                  <SelectItem value="id-asc">ID ↑</SelectItem>
                  <SelectItem value="id-desc">ID ↓</SelectItem>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="qty">Quantity</SelectItem>
                  <SelectItem value="department">Department</SelectItem>
                </SelectContent>
              </Select>

              {/* Quick toggle for sorting by Asset ID */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSortBy((s) => (s === 'id-asc' ? 'id-desc' : 'id-asc'))}
                className="shrink-0"
                aria-label="Toggle sort by Asset ID"
                title="Sort by Asset ID"
              >
                <span className="mr-2">Asset ID</span>
                {sortBy === 'id-asc' ? <ArrowUp className="h-4 w-4" /> : sortBy === 'id-desc' ? <ArrowDown className="h-4 w-4" /> : <ArrowUpDown className="h-4 w-4" />}
              </Button>

              <DateRangePicker className="w-full max-w-48" value={range} onChange={setRange} />
              <FilterChips chips={catalogueChips} onClear={clearCatalogueFilters} />
              {/* Saved Views */}
              <Select value={savedView} onValueChange={setSavedView}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Saved view" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All assets</SelectItem>
                  <SelectItem value="needing-audit">Needing audit</SelectItem>
                  <SelectItem value="expiring-30">Expiring in 30 days</SelectItem>
                  <SelectItem value="expiring-90">Expiring in 90 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Bulk actions bar (visible when any selected) */}
  {selectedIds.size > 0 && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 shadow-sm backdrop-blur-sm">
            <div className="text-sm font-medium text-primary">{selectedIds.size} selected</div>
            <div className="flex gap-2 flex-wrap items-center">
              <Button
                variant="outline"
                size="sm"
                disabled={selectedIds.size !== 2 || !access.can("asset_compare")}
                title={selectedIds.size === 2 ? "Compare the two selected assets" : "Select exactly two assets to compare"}
                onClick={() => setCompareOpen(true)}
              >
                Compare
              </Button>
              {/* Bulk assign property */}
              {access.can("assets", "edit") && (
                <div className="flex items-center gap-2">
                  <Select value={bulkProperty} onValueChange={setBulkProperty}>
                    <SelectTrigger className="w-48"><SelectValue placeholder="Assign property" /></SelectTrigger>
                    <SelectContent>
                      {bulkPropertyOptions.map((pid) => (
                        <SelectItem key={pid} value={pid}>{propsById[pid]?.name || pid}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!bulkProperty}
                    onClick={async () => {
                      const ids = Array.from(selectedIds);
                      if (!ids.length || !bulkProperty) return;
                      // Enforce access guard for managers on the Apply action as well
                      if (role === 'manager' && !bulkPropertyOptions.includes(bulkProperty)) {
                        toast.error('You do not have access to assign to this property');
                        return;
                      }
                      try {
                        await Promise.all(ids.map(async (id) => {
                          try { await updateAsset(id, { property: bulkProperty, property_id: bulkProperty } as any); }
                          catch { setAssets((prev) => prev.map(a => a.id === id ? { ...a, property: bulkProperty, property_id: bulkProperty } : a)); }
                        }));
                        toast.success('Property assigned');
                      } catch { toast.error('Failed to assign property'); }
                    }}
                  >Apply</Button>
                </div>
              )}
              {/* Bulk change condition */}
              {role !== 'user' && (
                <div className="flex items-center gap-2">
                  <Select value={bulkCondition} onValueChange={setBulkCondition}>
                    <SelectTrigger className="w-44"><SelectValue placeholder="Change condition" /></SelectTrigger>
                    <SelectContent>
                      {['Excellent','Good','Fair','Poor','Broken'].map(c => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!bulkCondition}
                    onClick={async () => {
                      const ids = Array.from(selectedIds);
                      if (!ids.length || !bulkCondition) return;
                      try {
                        await Promise.all(ids.map(async (id) => {
                          try { await updateAsset(id, { condition: bulkCondition } as any); }
                          catch { setAssets((prev) => prev.map(a => a.id === id ? { ...a, condition: bulkCondition } : a)); }
                        }));
                        toast.success('Condition updated');
                      } catch { toast.error('Failed to update condition'); }
                    }}
                  >Apply</Button>
                </div>
              )}
              {/* Export selected */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const ids = new Set(selectedIds);
                  const rows = sortedAssets.filter(a => ids.has(a.id)).map(a => {
                    const base = {
                      id: a.id,
                      name: a.name,
                      type: a.type,
                      property: propsById[a.property]?.name || a.property,
                      department: a.department || '',
                      quantity: a.quantity,
                      serialNumber: a.serialNumber || '',
                      condition: a.condition || '',
                      status: a.status,
                      purchaseDate: a.purchaseDate || '',
                      expiryDate: a.expiryDate || '',
                      location: a.location || '',
                      description: (a.description || '').toString().replace(/\n/g,' '),
                    } as Record<string, string | number>;
                    if (role === 'admin') {
                      base['createdBy'] = (a.createdByName || a.createdByEmail || a.createdById || '') as string;
                    }
                    return base;
                  });
                  if (!rows.length) { toast.info('Nothing selected'); return; }
                  const cols = Object.keys(rows[0]);
                  const header = cols.join(',');
                  const lines = rows.map(r => cols.map(c => {
                    const v = (r[c as keyof typeof r] ?? '').toString().replace(/"/g,'""');
                    return /[",\n]/.test(v) ? `"${v}"` : v;
                  }).join(','));
                  if (!access.can('assets','export')) { toast.error('Export permission required'); return; }
                  const csv = [header, ...lines].join('\n');
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url; a.download = `assets_selection_${new Date().toISOString().slice(0,10)}.csv`;
                  document.body.appendChild(a); a.click(); document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }}
              >Export Selection</Button>
              <Button
                variant="outline"
                size="sm"
    disabled={!access.can("assets", "export")} onClick={() => setExportOpen(true)}
              >
    Generate & Download QR Sheet
              </Button>
              {access.can("assets", "delete") && selectedIds.size > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={async () => {
                    const targets = sortedAssets.filter(a => selectedIds.has(a.id));
                    await handleDeleteGroup(targets);
                    setSelectedIds(new Set());
                  }}
                >
                  Delete Selected
                </Button>
              )}
              {/* Removed top-level Request Edit button; action moved inline per item */}
              <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>Clear</Button>
            </div>
          </div>
        )}

        {/* Assets Table */}
        <Card className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">
          <CardHeader className="flex flex-col gap-1 border-b border-border/60 bg-muted/30 px-6 py-5">
            <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-2">
                <div>
                  <CardTitle className="text-lg font-semibold">Asset Catalogue</CardTitle>
                  <CardDescription>All assets that match the filters and scope above</CardDescription>
                </div>
              </div>
              <div role="status" className="text-xs text-muted-foreground md:text-right bg-background/50 px-3 py-1 rounded-full border border-border/50">
                {groupedRows.length > 0
                  ? `Showing ${(pageStart + 1).toLocaleString()}–${(pageStart + pageGroups.length).toLocaleString()} of ${groupedRows.length.toLocaleString()} groups`
                  : "Showing 0 groups"} • {sortedAssets.length.toLocaleString()} item{sortedAssets.length === 1 ? '' : 's'}
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {loadError ? (
              <ErrorState className="m-6" title="Catalogue unavailable" description={loadError} onRetry={() => { setLoadError(null); setLoadingUI(true); void fetchAssets(); }} />
            ) : groupedRows.length === 0 ? (
              <EmptyState
                className="m-6"
                icon={Package}
                title={catalogueHasFilters || assets.length > 0 ? "No assets in this view" : "Add your first asset"}
                description={catalogueHasFilters || assets.length > 0 ? "Adjust the filters or add an asset to fill the catalogue." : "Create an asset, then print a label so it can be scanned in the field."}
                action={!catalogueHasFilters && assets.length === 0 ? <Button size="sm" onClick={openNewAsset}>Add asset</Button> : catalogueHasFilters ? <Button size="sm" variant="outline" onClick={clearCatalogueFilters}>Clear filters</Button> : undefined}
              />
            ) : null}
            <div className={cn("cq-narrow-only space-y-3 p-4", groupedRows.length === 0 && "hidden")}>
              {pageGroups.map((group) => {
                const { rep, members, totalQty, key } = group;
                const allSelected = members.every((m) => selectedIds.has(m.id));
                return (
                  <div key={key} className="rounded-xl border border-border/70 bg-card p-4 shadow-sm">
                    <div className="flex items-start gap-3">
                      <Checkbox
                        aria-label={`Select ${rep.name || rep.id}`}
                        checked={allSelected}
                        onCheckedChange={(checked) => {
                          const next = new Set(selectedIds);
                          if (checked) members.forEach((m) => next.add(m.id));
                          else members.forEach((m) => next.delete(m.id));
                          setSelectedIds(next);
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-foreground">{rep.name || rep.id}</p>
                          {getStatusBadge(rep.status)}
                        </div>
                        <p className="mt-1 font-mono text-xs text-muted-foreground">{members.length > 1 ? `${members[0]?.id} · ${members.length} items` : rep.id}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{propertyDisplayName(String(rep.property))} · Qty {totalQty}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleDuplicateAsset(members.length === 1 ? members[0] : rep)}>Duplicate</Button>
                      <Button size="sm" variant="outline" onClick={() => handleGenerateQR(rep)}>QR</Button>
                      {(role === "admin" || approverPropIds.has(String(rep.property_id || rep.property || ""))) && (
                        <Button size="sm" variant="outline" onClick={() => handleEditAsset(rep)}>Edit</Button>
                      )}
                      {role === "admin" && (
                        <Button size="sm" variant="outline" className="text-destructive" onClick={() => members.length > 1 ? handleDeleteGroup(members) : handleDeleteAsset(rep.id)}>Delete</Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className={cn("cq-wide-only overflow-x-auto", groupedRows.length === 0 && "hidden")}>
              <Table dense={prefs.dense} stickyHeader stickyFirstCol className="text-sm">
              <TableHeader className="bg-muted/50">
                <TableRow className="hover:bg-transparent border-b border-border/60">
                    {isVisible('select') && (
                    <TableHead className="w-10 pl-6">
                      <Checkbox
                        aria-label="Select all assets on this page"
                        checked={pageMembers.length > 0 && selectedOnPage === pageMembers.length
                          ? true
                          : selectedOnPage > 0 ? "indeterminate" : false}
                        onCheckedChange={(checked) => {
                          setSelectedIds((previous) => {
                            const next = new Set(previous);
                            for (const asset of pageMembers) {
                              if (checked === true) next.add(asset.id);
                              else next.delete(asset.id);
                            }
                            return next;
                          });
                        }}
                      />
                    </TableHead>)}
                    {isVisible('id') && (
                      <TableHead className="whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSortBy((s) => (s === 'id-asc' ? 'id-desc' : 'id-asc'))}
                          className="inline-flex items-center gap-1 hover:text-foreground/80"
                          aria-label="Sort by Asset ID"
                          title="Sort by Asset ID"
                        >
                          Asset ID
                          {sortBy === 'id-asc' ? (
                            <ArrowUp className="h-3.5 w-3.5" />
                          ) : sortBy === 'id-desc' ? (
                            <ArrowDown className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowUpDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </TableHead>
                    )}
                    {isVisible('name') && <TableHead>Name</TableHead>}
                    {isVisible('type') && <TableHead>Type</TableHead>}
                    {isVisible('property') && <TableHead>Property</TableHead>}
                    {isVisible('department') && <TableHead>Department</TableHead>}
                    {isVisible('qty') && <TableHead>Quantity</TableHead>}
                    {isVisible('location') && <TableHead>Location</TableHead>}
                    {isVisible('purchaseDate') && <TableHead>Purchase Date</TableHead>}
                    {isVisible('status') && <TableHead>Status</TableHead>}
                    {isVisible('approval') && <TableHead>Approval</TableHead>}
                    {isVisible('createdBy') && <TableHead>Created By</TableHead>}
                    {isVisible('serial') && <TableHead>Serial</TableHead>}
                    {isVisible('description') && <TableHead>Description</TableHead>}
                    {isVisible('actions') && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageGroups.map((group) => {
                  const { rep, members, totalQty, key } = group;
                  const allSelected = members.every(m => selectedIds.has(m.id));
                  const isExpanded = expandedGroups.has(key);
                  const toggleExpanded = () => {
                    setExpandedGroups(prev => {
                      const next = new Set(prev);
                      if (next.has(key)) next.delete(key); else next.add(key);
                      return next;
                    });
                  };
                  return (
                    <Fragment key={key}>
                    <TableRow className="transition-colors hover:bg-primary/5 border-b border-border/60">
                      {isVisible('select') && (
                        <TableCell className="w-10 pl-6">
                          <Checkbox
                            aria-label={`Select group ${key}`}
                            checked={allSelected}
                            onCheckedChange={(checked) => {
                              const next = new Set(selectedIds);
                              if (checked) {
                                for (const m of members) next.add(m.id);
                              } else {
                                for (const m of members) next.delete(m.id);
                              }
                              setSelectedIds(next);
                            }}
                          />
                        </TableCell>
                      )}
                      {isVisible('id') && (
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            {members.length > 1 ? (
                              <button
                                type="button"
                                onClick={toggleExpanded}
                                aria-label={isExpanded ? 'Collapse group' : 'Expand group'}
                                aria-expanded={isExpanded}
                                className="text-muted-foreground hover:text-foreground inline-flex items-center"
                              >
                                {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                              </button>
                            ) : null}
                            <div className="flex flex-col justify-center">
                              <span className="font-mono text-sm">{members[0]?.id}</span>
                              {members.length > 1 && !isExpanded && (
                                <span className="text-[11px] text-muted-foreground">+{members.length - 1} more</span>
                              )}
                            </div>
                          </div>
                        </TableCell>
                      )}
                      {isVisible('name') && (
                        <TableCell>
                          <span className="font-medium text-foreground/90 leading-5">
                            {rep.name || rep.id}
                          </span>
                        </TableCell>
                      )}
                      {isVisible('type') && (
                        <TableCell>
                          {rep.type ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground/80">
                              <Package className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="truncate whitespace-nowrap">{rep.type}</span>
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      )}
                      {isVisible('property') && (
                        <TableCell>
                          <div className="flex flex-col gap-0.5 text-sm">
                            <span className="font-medium text-foreground/90">{propertyDisplayName(String(rep.property))}</span>
                            <span className="text-[11px] text-muted-foreground">{displayPropertyCode(String(rep.property))}</span>
                          </div>
                        </TableCell>
                      )}
                      {isVisible('department') && (
                        <TableCell>
                          {rep.department ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground/80">
                              <Users className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="truncate whitespace-nowrap">{rep.department}</span>
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      )}
                      {isVisible('qty') && (
                        <TableCell>
                          {!isExpanded ? (
                            <span className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-1 text-sm font-semibold text-foreground">
                              <Package className="h-3.5 w-3.5 text-muted-foreground" />
                              {totalQty}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">{members.length} item{members.length===1?'':'s'}</span>
                          )}
                        </TableCell>
                      )}
                      {isVisible('location') && <TableCell>{rep.location || '-'}</TableCell>}
                      {isVisible('purchaseDate') && <TableCell>{rep.purchaseDate}</TableCell>}
                      {isVisible('status') && <TableCell>{getStatusBadge(rep.status)}</TableCell>}
                      {isVisible('approval') && (
                        <TableCell>
                          {/* Show approval indicator if ANY member has a pending approval */}
                          {(() => {
                            const pending = members.find(m => approvalsByAsset[m.id]);
                            if (pending) {
                              const st = approvalsByAsset[pending.id]?.status;
                              return (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div className="inline-flex items-center gap-1 text-primary">
                                        <ShieldCheck className="h-4 w-4" />
                                        <span className="text-xs">{st === 'pending_manager' ? 'Mgr' : 'Admin'}</span>
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      Pending {st === 'pending_manager' ? 'Manager' : 'Admin'} approval
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              );
                            }
                            return <span className="text-xs text-muted-foreground">-</span>;
                          })()}
                        </TableCell>
                      )}
                      {isVisible('createdBy') && (
                        <TableCell>
                          {rep.createdByName || rep.createdByEmail || rep.createdById || '-'}
                        </TableCell>
                      )}
                      {isVisible('serial') && <TableCell>{rep.serialNumber || '-'}</TableCell>}
                      {isVisible('description') && <TableCell>{rep.description || '-'}</TableCell>}
                      {isVisible('actions') && (
                        <TableCell>
                          <div className="flex gap-2">
                            {/* Allow inline edit/delete only when the group is a single item to avoid ambiguity */}
                            {(members.length === 1 || isExpanded) && (role === 'admin' || approverPropIds.has(String(rep.property_id || rep.property || ''))) && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditAsset(rep)}
                                className="h-8 w-8 p-0"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            )}
                            {(members.length === 1 || isExpanded) && role !== 'admin' && !approverPropIds.has(String(rep.property_id || rep.property || '')) && (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  const target = members.length === 1 ? members[0] : rep;
                                  setRequestEditAsset(target as any);
                                  setRequestEditOpen(true);
                                }}
                                className="h-8 w-8 p-0"
                                aria-label="Request edit with approval"
                                title="Request edit with approval"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDuplicateAsset(members.length === 1 ? members[0] : rep)}
                              className="h-8 w-8 p-0"
                              aria-label={`Duplicate ${rep.id}`}
                              title="Duplicate"
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleGenerateQR(rep)}
                              className="h-8 w-8 p-0"
                            >
                              <QrCode className="h-4 w-4" />
                            </Button>
                            {access.can("assets", "delete") && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  if (members.length > 1) {
                                    handleDeleteGroup(members);
                                  } else {
                                    handleDeleteAsset(rep.id);
                                  }
                                }}
                                className="h-8 w-8 p-0 text-destructive hover:text-destructive dark:text-red-400 dark:hover:text-red-300"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                    {isExpanded && members.length > 0 && (
                      <>
                        {members
                          .slice(1) // exclude representative (already shown in group row)
                          .sort((a, b) => {
                            const parse = (id: string): { prefix: string; num: number } | null => {
                              const m = String(id).match(/^(.*?)(\d+)$/);
                              if (!m) return null;
                              return { prefix: m[1], num: Number(m[2]) };
                            };
                            const pa = parse(String(a.id));
                            const pb = parse(String(b.id));
                            if (pa && pb) {
                              const prefCmp = pa.prefix.localeCompare(pb.prefix);
                              if (prefCmp !== 0) return prefCmp;
                              return pa.num - pb.num;
                            }
                            return String(a.id).localeCompare(String(b.id));
                          })
                          .reverse() // show newest / highest id first
                          .map((asset) => (
                            <TableRow key={`${key}::${asset.id}`} className="bg-muted/20">
                              {isVisible('select') && (
                                <TableCell className="w-10 pl-6">
                                  <Checkbox
                                    aria-label={`Select ${asset.id}`}
                                    checked={selectedIds.has(asset.id)}
                                    onCheckedChange={(checked) => {
                                      const next = new Set(selectedIds);
                                      if (checked) next.add(asset.id); else next.delete(asset.id);
                                      setSelectedIds(next);
                                    }}
                                  />
                                </TableCell>
                              )}
                              {isVisible('id') && <TableCell className="font-mono pl-6 text-sm">{asset.id}</TableCell>}
                              {isVisible('name') && (
                                <TableCell>
                                  <span className="text-sm">{asset.name || asset.id}</span>
                                </TableCell>
                              )}
                              {isVisible('type') && (
                                <TableCell>
                                  {asset.type ? (
                                    <span className="inline-flex items-center gap-1 text-sm font-medium text-foreground/80">
                                      <Package className="h-3.5 w-3.5 text-muted-foreground" />
                                      <span className="truncate whitespace-nowrap">{asset.type}</span>
                                    </span>
                                  ) : (
                                    <span className="text-sm text-muted-foreground">-</span>
                                  )}
                                </TableCell>
                              )}
                              {isVisible('property') && (
                                <TableCell>
                                  <div className="flex flex-col gap-0.5 text-sm">
                                    <span className="font-medium text-foreground/90">{propertyDisplayName(String(asset.property))}</span>
                                    <span className="text-[10px] text-muted-foreground">{displayPropertyCode(String(asset.property))}</span>
                                  </div>
                                </TableCell>
                              )}
                              {isVisible('department') && (
                                <TableCell>
                                  {asset.department ? (
                                    <span className="inline-flex items-center gap-1 text-sm font-medium text-foreground/80">
                                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                                      <span className="truncate whitespace-nowrap">{asset.department}</span>
                                    </span>
                                  ) : (
                                    <span className="text-sm text-muted-foreground">-</span>
                                  )}
                                </TableCell>
                              )}
                              {isVisible('qty') && (
                                <TableCell>
                                  <span className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-1 text-sm font-semibold text-foreground">
                                    <Package className="h-3.5 w-3.5 text-muted-foreground" />
                                    {asset.quantity}
                                  </span>
                                </TableCell>
                              )}
                              {isVisible('location') && <TableCell className="text-sm">{asset.location || '-'}</TableCell>}
                              {isVisible('purchaseDate') && <TableCell className="text-sm">{asset.purchaseDate}</TableCell>}
                              {isVisible('status') && <TableCell>{getStatusBadge(asset.status)}</TableCell>}
                              {isVisible('approval') && (
                                <TableCell>
                                  {approvalsByAsset[asset.id] ? (
                                    <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <div className="inline-flex items-center gap-1 text-primary">
                                            <ShieldCheck className="h-4 w-4" />
                                            <span className="text-sm">{approvalsByAsset[asset.id]?.status === 'pending_manager' ? 'Mgr' : 'Admin'}</span>
                                          </div>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          Pending {approvalsByAsset[asset.id]?.status === 'pending_manager' ? 'Manager' : 'Admin'} approval
                                        </TooltipContent>
                                      </Tooltip>
                                    </TooltipProvider>
                                  ) : (
                                    <span className="text-sm text-muted-foreground">-</span>
                                  )}
                                </TableCell>
                              )}
                              {isVisible('createdBy') && (
                                <TableCell className="text-sm">{asset.createdByName || asset.createdByEmail || asset.createdById || '-'}</TableCell>
                              )}
                              {isVisible('serial') && <TableCell className="text-sm">{asset.serialNumber || '-'}</TableCell>}
                              {isVisible('description') && <TableCell className="text-sm">{asset.description || '-'}</TableCell>}
                              {isVisible('actions') && (
                                <TableCell>
                                  <div className="flex gap-2">
                                    {(role === 'admin' || approverPropIds.has(String(asset.property_id || asset.property || ''))) && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleEditAsset(asset)}
                                        className="h-8 w-8 p-0"
                                      >
                                        <Edit className="h-4 w-4" />
                                      </Button>
                                    )}
                                    {role !== 'admin' && !approverPropIds.has(String(asset.property_id || asset.property || '')) && (
                                      <Button
                                        size="sm"
                                        variant="secondary"
                                        onClick={() => { setRequestEditAsset(asset as any); setRequestEditOpen(true); }}
                                        className="h-8 w-8 p-0"
                                        aria-label="Request edit with approval"
                                        title="Request edit with approval"
                                      >
                                        <Edit className="h-4 w-4" />
                                      </Button>
                                    )}
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleDuplicateAsset(asset)}
                                      className="h-8 w-8 p-0"
                                      aria-label={`Duplicate ${asset.id}`}
                                      title="Duplicate"
                                    >
                                      <Copy className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleGenerateQR(asset)}
                                      className="h-8 w-8 p-0"
                                    >
                                      <QrCode className="h-4 w-4" />
                                    </Button>
                                    {access.can("assets", "delete") && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleDeleteAsset(asset.id)}
                                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    )}
                                  </div>
                                </TableCell>
                              )}
                            </TableRow>
                          ))}
                      </>
                    )}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
            </div>
            {!loadError && pageCount > 1 && (
              <Pagination aria-label="Asset catalogue pages" className="flex-wrap items-center gap-3 border-t border-border/60 p-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  <ChevronLeft aria-hidden="true" className="mr-1 h-4 w-4" />
                  Previous
                </Button>
                <span className="text-sm tabular-nums text-muted-foreground">
                  Page {currentPage} of {pageCount}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage === pageCount}
                  onClick={() => setPage(currentPage + 1)}
                >
                  Next
                  <ChevronRight aria-hidden="true" className="ml-1 h-4 w-4" />
                </Button>
              </Pagination>
            )}
          </CardContent>
      </Card>

          {/* Export modal */}
          <Dialog open={exportOpen} onOpenChange={setExportOpen}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Export QR Sheet</DialogTitle>
                <DialogDescription>Choose a file format and print layout.</DialogDescription>
              </DialogHeader>
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium">Format</label>
          <div className="mt-1 flex gap-3">
                      <label className="inline-flex items-center gap-2 text-sm">
                        <input type="radio" name="fmt" checked={exportFmt==='png'} onChange={() => setExportFmt('png')} /> PNG
                      </label>
                      <label className="inline-flex items-center gap-2 text-sm">
            <input type="radio" name="fmt" checked={exportFmt==='pdf'} onChange={() => setExportFmt('pdf')} /> PDF
                      </label>
                      <label className="inline-flex items-center gap-2 text-sm">
                        <input type="radio" name="fmt" checked={exportFmt==='label'} onChange={() => setExportFmt('label')} /> Label (roll printer)
                      </label>
                    </div>
                  </div>
                  {exportFmt !== 'label' && (
                  <div>
                    <label className="text-sm font-medium">Orientation</label>
                    <div className="mt-1 flex gap-3">
                      <label className="inline-flex items-center gap-2 text-sm">
                        <input type="radio" name="orient" checked={exportOrientation==='portrait'} onChange={() => setExportOrientation('portrait')} /> Portrait
                      </label>
                      <label className="inline-flex items-center gap-2 text-sm">
                        <input type="radio" name="orient" checked={exportOrientation==='landscape'} onChange={() => setExportOrientation('landscape')} /> Landscape
                      </label>
                    </div>
                  </div>
                  )}
                  {exportFmt === 'label' && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Label size</label>
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-2 items-center">
                        <label className="inline-flex items-center gap-1 text-sm">
                          <input type="radio" name="labelMode" checked={!labelUseCustom} onChange={() => setLabelUseCustom(false)} /> Preset
                        </label>
                        <label className="inline-flex items-center gap-1 text-sm">
                          <input type="radio" name="labelMode" checked={labelUseCustom} onChange={() => setLabelUseCustom(true)} /> Custom
                        </label>
                      </div>
                      {!labelUseCustom ? (
                        <Select value={labelPresetId} onValueChange={(v) => { setLabelPresetId(v); }}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select label size" />
                          </SelectTrigger>
                          <SelectContent>
                            {LABEL_PRESETS.map(lp => (
                              <SelectItem key={lp.id} value={lp.id}>{lp.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="text-xs text-muted-foreground">Width</label>
                            <Input value={labelCustomWidth} onChange={(e) => setLabelCustomWidth(e.target.value)} placeholder={labelUnits==='in'?'inches':'mm'} />
                          </div>
                          <div>
                            <label className="text-xs text-muted-foreground">Height</label>
                            <Input value={labelCustomHeight} onChange={(e) => setLabelCustomHeight(e.target.value)} placeholder={labelUnits==='in'?'inches':'mm'} />
                          </div>
                          <div className="flex items-end">
                            <div className="flex gap-3">
                              <label className="inline-flex items-center gap-1 text-sm">
                                <input type="radio" name="labelUnits" checked={labelUnits==='in'} onChange={() => setLabelUnits('in')} /> in
                              </label>
                              <label className="inline-flex items-center gap-1 text-sm">
                                <input type="radio" name="labelUnits" checked={labelUnits==='mm'} onChange={() => setLabelUnits('mm')} /> mm
                              </label>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">Prints one label per page sized exactly to your label. Use your printer options for material and density.</p>
                  </div>
                  )}
                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="ghost" onClick={() => setExportOpen(false)}>Cancel</Button>
                    <Button
                      onClick={async () => {
                        try {
                          const base = (import.meta as any)?.env?.VITE_PUBLIC_BASE_URL || 'https://samsproject.in';
                          const normalizedBase = (base || '').replace(/\/$/, '');
                          // Only export explicitly selected asset IDs (no implicit group expansion)
                          const targets = assets.filter(a => selectedIds.has(a.id));
                          if (!targets.length) { toast.info('Nothing selected'); return; }
                          const images: string[] = [];
                          // Generate one QR per target asset (grouped)
                          let createdCount = 0;
                          const createdIds: string[] = [];
                          for (let i = 0; i < targets.length; i++) {
                            const a = targets[i];
                            const url = `${normalizedBase}/assets/${a.id}`;
                            const raw = await QRCode.toDataURL(url, { width: 512, margin: 2, color: { dark: '#000', light: '#FFF' }, errorCorrectionLevel: 'M' });
                            const labeled = await composeQrWithLabel(raw, { assetId: a.id, topText: a.name || 'Scan to view asset' });
                            images.push(labeled);
                            // Persist QR record so it appears in QR Codes page
                            try {
                              if (hasSupabaseEnv) {
                                const payload: SbQRCode = {
                                  id: `QR-${a.id}-${Date.now()}`,
                                  assetId: a.id,
                                  property: a.property ?? null,
                                  generatedDate: new Date().toISOString().slice(0,10),
                                  status: 'Generated',
                                  printed: false,
                                  imageUrl: labeled,
                                } as any;
                                await createQRCode(payload);
                                createdIds.push(payload.id);
                                createdCount++;
                              }
                            } catch (e) {
                              console.error('Failed to create QR record for', a.id, e);
                            }
                          }
                          // Log bulk activity summary
                          try { await logActivity('qr_bulk_generated', `Generated ${targets.length} QR code(s) for export`); } catch {}
                          if (exportFmt === 'png') {
                            const { dataUrl } = await composeQrA4Sheet(images, { orientation: exportOrientation });
                            const aEl = document.createElement('a');
                            aEl.href = dataUrl;
                            aEl.download = `qr-selected-${new Date().toISOString().slice(0,10)}.png`;
                            aEl.click();
                          } else if (exportFmt === 'pdf') {
                            // Print-to-PDF via hidden iframe to avoid popup blockers
                            const { dataUrl } = await composeQrA4Sheet(images, { orientation: exportOrientation });
                            const pageCss = exportOrientation==='portrait' ? '@page { size: A4 portrait; margin: 0; }' : '@page { size: A4 landscape; margin: 0; }';
                            const iframe = document.createElement('iframe');
                            iframe.style.position = 'fixed';
                            iframe.style.right = '0';
                            iframe.style.bottom = '0';
                            iframe.style.width = '0';
                            iframe.style.height = '0';
                            iframe.style.border = '0';
                            document.body.appendChild(iframe);
                            const doc = iframe.contentWindow?.document;
                            doc?.open();
                            const pageDims = exportOrientation==='portrait' ? 'width:210mm;height:297mm;' : 'width:297mm;height:210mm;';
                            const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8"/>
    <title>QR Sheet</title>
    <style>
      ${pageCss}
      html, body { margin: 0; padding: 0; }
      .page { ${pageDims} margin: 0; display: flex; align-items: center; justify-content: center; }
      .page img { width: 100%; height: 100%; object-fit: contain; display: block; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    </style>
  </head>
  <body>
    <div class="page"><img id="sheet" src="${dataUrl}" /></div>
  </body>
</html>`;
                            doc?.write(html);
                            doc?.close();
                            const imgEl = doc?.getElementById('sheet') as HTMLImageElement | null;
                            const triggerPrint = () => {
                              try {
                                iframe.contentWindow?.focus();
                                // slight delay ensures layout sizes are applied before printing
                                setTimeout(() => iframe.contentWindow?.print(), 50);
                              } finally {
                                // remove iframe after a short delay
                                setTimeout(() => {
                                  try { document.body.removeChild(iframe); } catch {}
                                }, 1000);
                              }
                            };
                            if (imgEl && !imgEl.complete) {
                              imgEl.onload = () => setTimeout(triggerPrint, 50);
                            } else {
                              setTimeout(triggerPrint, 300);
                            }
                            // Mark printed in history for PDF path
                            try {
                              if (hasSupabaseEnv && createdIds.length) {
                                await Promise.all(createdIds.map(id => updateQRCode(id, { printed: true, status: 'Printed' } as any)));
                              }
                            } catch {}
                          } else if (exportFmt === 'label') {
                            let widthIn = 4, heightIn = 6;
                            if (!labelUseCustom) {
                              const preset = LABEL_PRESETS.find(p => p.id === labelPresetId) || LABEL_PRESETS[0];
                              widthIn = preset.widthIn; heightIn = preset.heightIn;
                            } else {
                              const w = parseFloat(labelCustomWidth) || 1;
                              const h = parseFloat(labelCustomHeight) || 1;
                              if (labelUnits === 'mm') { widthIn = w / 25.4; heightIn = h / 25.4; } else { widthIn = w; heightIn = h; }
                            }
                            await printImagesAsLabels(images, { widthIn, heightIn, orientation: 'portrait', fit: 'contain' });
                            // Mark printed in history for Label path
                            try {
                              if (hasSupabaseEnv && createdIds.length) {
                                await Promise.all(createdIds.map(id => updateQRCode(id, { printed: true, status: 'Printed' } as any)));
                              }
                            } catch {}
                          }
                        } finally {
                          setExportOpen(false);
                        }
                      }}
                    >
                      Export
                    </Button>
                  </div>
                </div>
            </DialogContent>
          </Dialog>
          </Fragment>
        )}
    <AssetCompareDialog
      open={compareOpen}
      onOpenChange={setCompareOpen}
      left={sortedAssets.find((asset) => asset.id === Array.from(selectedIds)[0])}
      right={sortedAssets.find((asset) => asset.id === Array.from(selectedIds)[1])}
      propertyName={(id) => propsById[id]?.name || id}
    />
    <BulkImportModal 
      open={showBulkImport} 
      onOpenChange={setShowBulkImport} 
      onSuccess={() => {
        fetchAssets();
      }}
      propertyCount={propertyOptions.length}
    />
    <RequestEditModal
      open={requestEditOpen}
      asset={requestEditAsset}
      onClose={() => setRequestEditOpen(false)}
      onSubmitted={async ({ patch, notes }) => {
        try {
          const raw = localStorage.getItem('auth_user');
          let me = 'user';
          try { const u = raw ? JSON.parse(raw) : null; me = u?.email || u?.id || 'user'; } catch {}
          if (!requestEditAsset) { toast.error('No asset selected'); return; }
          await submitApproval({ assetId: requestEditAsset.id, action: 'edit', requestedBy: me, notes, patch });
          toast.success('Edit request submitted for manager approval');
          setRequestEditOpen(false);
          // refresh approval indicators
          try {
            let dept: string | undefined;
            try { const au = raw ? JSON.parse(raw) : null; dept = au?.department || undefined; } catch {}
            const list = await listApprovals(undefined, dept || undefined);
            const pending = list
              .filter(a => a.status === 'pending_manager' || a.status === 'pending_admin')
              .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
            const map: Record<string, ApprovalRequest> = {} as any;
            for (const a of pending) { if (!map[a.assetId]) map[a.assetId] = a; }
            setApprovalsByAsset(map);
          } catch {}
        } catch (e:any) {
          console.error(e);
          toast.error(e?.message || 'Failed to submit edit request');
        }
      }}
    />
    </div>
  );
}

// Utility to convert a string into a color (HSL format)
// (removed thumbnail color helper)
