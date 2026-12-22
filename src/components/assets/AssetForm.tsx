import { useConfirm } from "@/components/common/ConfirmDialog";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { CalendarIcon, Save, ClipboardList, MapPin, Info, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { hasSupabaseEnv } from "@/lib/supabaseClient";
import { listProperties, type Property } from "@/services/properties";
import { getAccessiblePropertyIdsForCurrentUser } from '@/services/userAccess';
import { getLicenseSnapshot, type LicenseSnapshot } from '@/services/license';
import { listItemTypes, createItemType, deleteItemType } from "@/services/itemTypes";
import { listDepartments, type Department } from "@/services/departments";
import { listUserDepartmentAccess } from "@/services/userDeptAccess";
import { isDemoMode } from "@/lib/demo";
import { Checkbox } from "@/components/ui/checkbox";

interface AssetFormProps {
  onSubmit?: (data: any) => boolean | void | Promise<boolean | void>;
  initialData?: any;
  submitLabel: string;
  onCancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}

function RequiredNote({ show }: { show: boolean }) {
  if (!show) return null;
  return <p className="text-xs text-destructive">This field is required.</p>;
}

export function AssetForm({ onSubmit, initialData, submitLabel, onCancel, onDirtyChange }: AssetFormProps) {
  const confirm = useConfirm();
  const [formData, setFormData] = useState({
    itemName: initialData?.itemName || "",
    description: initialData?.description || "",
    purchaseDate: initialData?.purchaseDate || undefined,
    quantity: initialData?.quantity || "",
    itemType: initialData?.itemType || "",
    expiryDate: initialData?.expiryDate || undefined,
    poNumber: initialData?.poNumber || "",
    property: initialData?.property || "",
    condition: initialData?.condition || "",
    serialNumber: initialData?.serialNumber || "",
    location: initialData?.location || "",
    department: initialData?.department || "",
    amcEnabled: initialData?.amcEnabled ?? false,
    amcStartDate: initialData?.amcStartDate || undefined,
    amcEndDate: initialData?.amcEndDate || undefined,
  });
  const [properties, setProperties] = useState<Property[]>([]);
  const [itemTypes, setItemTypes] = useState<string[]>([]);
  const [newType, setNewType] = useState<string>("");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [allowedDeptNames, setAllowedDeptNames] = useState<string[] | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [licenseSnap, setLicenseSnap] = useState<LicenseSnapshot | null>(null);
  const [licenseLoading, setLicenseLoading] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);

  useEffect(() => {
    (async () => {
      try {
        // Properties from Supabase (or fallback handled in page state)
        if (hasSupabaseEnv) {
          let props = await listProperties();
          // Filter by access for non-admin users
          try {
            const raw = (isDemoMode() ? (sessionStorage.getItem('demo_auth_user') || localStorage.getItem('demo_auth_user')) : null) || localStorage.getItem('auth_user');
            const cu = raw ? JSON.parse(raw) : null;
            const role = (cu?.role || '').toLowerCase();
            if (role !== 'admin') {
              const access = await getAccessiblePropertyIdsForCurrentUser();
              const accessIds = new Set(Array.from(access).map(String));
              const filtered = props.filter(p => accessIds.has(String(p.id)));
              // If editing and initialData property not in filtered, include it for visibility only
              if (initialData?.property && !filtered.find(p => p.id === initialData.property)) {
                const keep = props.find(p => p.id === initialData.property);
                if (keep) filtered.unshift(keep);
              }
              props = filtered;
            }
          } catch {}
          setProperties(props);
        } else {
          // fallback to common names when no Supabase
          setProperties([
            { id: "PROP-001", name: "Main Office", type: "Office", status: "Active", address: "", manager: "" } as any,
            { id: "PROP-002", name: "Warehouse", type: "Storage", status: "Active", address: "", manager: "" } as any,
            { id: "PROP-003", name: "Branch Office", type: "Office", status: "Active", address: "", manager: "" } as any,
            { id: "PROP-004", name: "Factory", type: "Manufacturing", status: "Active", address: "", manager: "" } as any,
          ]);
        }
      } catch (e) {
        console.error(e);
      }
      try {
        const types = await listItemTypes();
  const list = types.map(t => t.name);
  // Include current item's type if missing so it shows up in edit mode
  const cur = (initialData?.itemType || '').toString();
  setItemTypes(cur && !list.includes(cur) ? [...list, cur] : list);
      } catch (e) {
        console.error(e);
      }
  try {
        const list = await listDepartments();
        setDepartments(list);
      } catch (e) {
        console.error(e);
      }
      try {
        const raw = (isDemoMode() ? (sessionStorage.getItem('demo_auth_user') || localStorage.getItem('demo_auth_user')) : null) || localStorage.getItem('auth_user');
        const cu = raw ? JSON.parse(raw) : null;
        setCurrentUser(cu);
        // Load allowed departments for current user (self), when backend present
        if (hasSupabaseEnv && cu?.id) {
          try {
            const depts = await listUserDepartmentAccess(cu.id);
            setAllowedDeptNames(Array.isArray(depts) ? depts : []);
          } catch {
            setAllowedDeptNames([]);
          }
        } else {
          setAllowedDeptNames(null);
        }
      } catch {}
    })();
  }, []);

  const role = (currentUser?.role || '').toLowerCase();
  const effectiveAllowed: string[] = allowedDeptNames?.length
    ? allowedDeptNames
    : currentUser?.department ? [currentUser.department] : [];
  const allowed = new Set(effectiveAllowed.map(name => name.toLowerCase()));
  const fixedDepartment = role !== 'admin' && effectiveAllowed.length === 1 ? effectiveAllowed[0] : null;
  const departmentOptions = role === 'admin'
    ? departments
    : departments.filter(item => allowed.has(item.name.toLowerCase()));

  // A single assignment may be returned before, or independently of, the department list.
  const department = formData.department || fixedDepartment || "";

  // Fetch license snapshot when property changes
  useEffect(() => {
    (async () => {
      const pid = formData.property;
      if (!pid) { setLicenseSnap(null); return; }
      try {
        setLicenseLoading(true);
        const snap = await getLicenseSnapshot(pid);
        setLicenseSnap(snap);
      } catch {
        setLicenseSnap(null);
      } finally {
        setLicenseLoading(false);
      }
    })();
  }, [formData.property]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amcEnabled = Boolean(formData.amcEnabled);
    const amcStart = amcEnabled ? formData.amcStartDate : undefined;
    const amcEnd = amcEnabled ? formData.amcEndDate : undefined;

    if (amcEnabled) {
      if (!amcStart || !amcEnd) {
        toast.error("Select both AMC start and end dates");
        return;
      }
      if (amcEnd.getTime() < amcStart.getTime()) {
        toast.error("AMC end date must be after the start date");
        return;
      }
    }

    // For non-admins, if itemType not provided (hidden), default to "Other"
    const toSubmit = {
      ...formData,
      department,
      itemType: role === 'admin' ? formData.itemType : (formData.itemType || "Other"),
      amcEnabled,
      amcStartDate: amcEnabled ? amcStart : undefined,
      amcEndDate: amcEnabled ? amcEnd : undefined,
    };

    // Basic validation
    const deptVal = toSubmit.department?.toString().trim();
    const locVal = toSubmit.location?.toString().trim();
    const condVal = toSubmit.condition?.toString().trim();
    if (!toSubmit.itemName || !toSubmit.quantity || (role === 'admin' && !toSubmit.itemType) || !toSubmit.property || !deptVal || !locVal || !condVal) {
      setAttempted(true);
      return;
    }

    if (role !== 'admin' && allowed.size > 0 && !allowed.has(department.toLowerCase())) {
      toast.error("You are not allowed to create assets for this department");
      return;
    }

    try {
      const result = await onSubmit?.(toSubmit);
      if (result === true) {
        toast.success("Asset saved successfully!");
        if (!initialData) {
          setFormData({
            itemName: "",
            description: "",
            purchaseDate: undefined,
            quantity: "",
            itemType: "",
            expiryDate: undefined,
            poNumber: "",
            property: "",
            condition: "",
            serialNumber: "",
            location: "",
            department: "",
            amcEnabled: false,
            amcStartDate: undefined,
            amcEndDate: undefined,
          });
        }
      }
    } catch (err: any) {
      // Parent already surfaced error (e.g., modal). Do nothing here.
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setDirty(true);
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleToggleAmc = (enabled: boolean) => {
    setDirty(true);
    setFormData((prev) => ({
      ...prev,
      amcEnabled: enabled,
      amcStartDate: enabled ? prev.amcStartDate : undefined,
      amcEndDate: enabled ? prev.amcEndDate : undefined,
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="asset-editor grid min-w-0 gap-5">
      {attempted && (
        <div role="alert" className="col-span-full rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          Fill every field marked with * before saving.
        </div>
      )}
      <Card className="min-w-0 space-y-5 p-4 sm:p-6">
        <h2 className="flex items-center gap-2.5 text-base font-semibold">
          <ClipboardList className="h-5 w-5 text-primary" />
          Item details
        </h2>
        <div className="grid gap-4 asset-fields">
          <div className="space-y-2">
            <Label htmlFor="itemName">Item Name *</Label>
            <Input
              id="itemName"
              value={formData.itemName}
              onChange={(e) => handleInputChange("itemName", e.target.value)}
              placeholder="e.g., Dell Laptop, Office Chair"
              required
              aria-invalid={attempted && !formData.itemName.trim()}
              className={attempted && !formData.itemName.trim() ? "border-destructive" : undefined}
            />
            <RequiredNote show={attempted && !formData.itemName.trim()} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity *</Label>
            <Input
              id="quantity"
              type="number"
              inputMode="numeric"
              pattern="[0-9]*"
              value={formData.quantity}
              onChange={(e) => handleInputChange("quantity", e.target.value)}
              onWheel={(e) => {
                // Prevent accidental value changes (and large rerenders) when scrolling over the input
                // Blurring is a simple, reliable way across browsers
                try { (e.currentTarget as HTMLInputElement).blur(); } catch {}
              }}
              placeholder="Enter quantity"
              min="1"
              required
              aria-invalid={attempted && !String(formData.quantity).trim()}
              className={attempted && !String(formData.quantity).trim() ? "border-destructive" : undefined}
            />
            <RequiredNote show={attempted && !String(formData.quantity).trim()} />
            {licenseSnap && (
              <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                {licenseSnap.propertyLimit && licenseSnap.propertyLimit > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-background/80 px-2 py-0.5">
                    Property Remaining: {licenseSnap.propertyRemaining != null ? licenseSnap.propertyRemaining : '—'}
                  </span>
                )}
                {licenseLoading && <span>Updating…</span>}
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-2">
            <Label htmlFor="itemType">Item Type{role === 'admin' ? ' *' : ''}</Label>
            <Select value={formData.itemType} onValueChange={(value) => handleInputChange("itemType", value)}>
              <SelectTrigger id="itemType">
                <SelectValue placeholder="Select item type" />
              </SelectTrigger>
              <SelectContent>
                {itemTypes.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {role === 'admin' && (
              <details className="space-y-2">
                <summary className="cursor-pointer text-xs font-semibold text-primary">Manage item types</summary>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                  <Input
                    aria-label="New item type"
                    placeholder="Add new type"
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="sm:flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={async () => {
                      const name = newType.trim();
                      if (!name) return;
                      try {
                        const created = await createItemType(name);
                        setItemTypes((prev) => Array.from(new Set([...prev, created.name])));
                        setNewType("");
                        toast.success("Item type added");
                      } catch (e: any) {
                        console.error(e);
                        toast.error(e.message || "Failed to add item type");
                      }
                    }}
                  >
                    Add
                  </Button>
                </div>
                {itemTypes.length > 0 && (
                  <div className="grid max-h-40 gap-2 overflow-auto">
                    {itemTypes.map((t) => (
                      <div key={t} className="flex items-center justify-between rounded-md border border-border/60 bg-background/90 px-2 py-1 text-sm">
                        <span className="truncate pr-2">{t}</span>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          title={`Delete ${t}`}
                          onClick={async () => {
                            if (!await confirm({
                              title: `Delete item type "${t}"?`,
                              description: "This removes the type from the list of available item types.",
                              confirmLabel: "Delete type",
                            })) return;
                            try {
                              await deleteItemType(t);
                              setItemTypes((prev) => prev.filter((x) => x !== t));
                              setFormData((prev) => (prev.itemType === t ? { ...prev, itemType: "" } : prev));
                              toast.success("Item type deleted");
                            } catch (e: any) {
                              console.error(e);
                              toast.error(e.message || "Failed to delete item type");
                            }
                          }}
                        >
                          ×
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </details>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="condition">Condition *</Label>
            <Select value={formData.condition} onValueChange={(value) => handleInputChange("condition", value)}>
              <SelectTrigger id="condition">
                <SelectValue placeholder="Select condition" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="excellent">Excellent</SelectItem>
                <SelectItem value="good">Good</SelectItem>
                <SelectItem value="fair">Fair</SelectItem>
                <SelectItem value="poor">Poor</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <h2 className="flex items-center gap-2.5 border-t pt-5 text-base font-semibold">
          <MapPin className="h-5 w-5 text-primary" />
          Location & assignment
        </h2>
        <div className="grid gap-4 asset-fields">
          <div className="min-w-0 space-y-2">
            <Label htmlFor="property">Property *</Label>
            <Select value={formData.property} onValueChange={(value) => handleInputChange("property", value)}>
              <SelectTrigger id="property">
                <SelectValue placeholder="Select property" />
              </SelectTrigger>
              <SelectContent>
                {properties.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {licenseSnap && (
              <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                {licenseSnap.propertyLimit && licenseSnap.propertyLimit > 0 && licenseSnap.propertyUsage != null && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-background/80 px-2 py-0.5">
                    Property Usage: {licenseSnap.propertyUsage}/{licenseSnap.propertyLimit}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-2">
            <Label htmlFor="department">Department *</Label>
            {fixedDepartment ? (
              <button
                type="button"
                id="department"
                disabled
                className="min-h-10 w-full break-words rounded-lg border border-input bg-muted px-3 py-2 text-left text-sm font-semibold text-foreground"
              >
                {department}
              </button>
            ) : (
              <Select value={department} onValueChange={(value) => {
                if (value) handleInputChange("department", value);
              }}>
                <SelectTrigger id="department" className="h-auto min-h-10 [&>span]:line-clamp-none [&>span]:break-words">
                  <SelectValue placeholder="Select department">{department || "Select department"}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {departmentOptions.map(item => (
                    <SelectItem key={item.id} value={item.name}>{item.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Location *</Label>
            <Input
              id="location"
              value={formData.location}
              onChange={(e) => handleInputChange("location", e.target.value)}
              placeholder="e.g., Floor 2, Room 203"
              required
              aria-invalid={attempted && !formData.location.trim()}
              className={attempted && !formData.location.trim() ? "border-destructive" : undefined}
            />
            <RequiredNote show={attempted && !formData.location.trim()} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="serialNumber">Serial Number</Label>
            <Input
              id="serialNumber"
              value={formData.serialNumber}
              onChange={(e) => handleInputChange("serialNumber", e.target.value)}
              placeholder="Asset serial number"
            />
          </div>
        </div>
      </Card>

      <Card className="min-w-0 space-y-5 p-4 sm:p-6">
        <h2 className="flex items-center gap-2.5 text-base font-semibold">
          <CalendarIcon className="h-5 w-5 text-primary" />
          Purchase & maintenance
        </h2>
        <div className="grid gap-4 asset-dates">
          <div className="space-y-2">
            <Label htmlFor="purchaseDate">Purchase Date</Label>
            <DatePicker
              id="purchaseDate"
              date={formData.purchaseDate}
              setDate={(date) => handleInputChange("purchaseDate", date)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="expiryDate">Expiry Date</Label>
            <DatePicker
              id="expiryDate"
              date={formData.expiryDate}
              setDate={(date) => handleInputChange("expiryDate", date)}
            />
          </div>

          <div className="col-span-full space-y-2">
            <Label htmlFor="poNumber">PO Number</Label>
            <Input
              id="poNumber"
              value={formData.poNumber}
              onChange={(e) => handleInputChange("poNumber", e.target.value)}
              placeholder="Purchase Order Number"
            />
          </div>
        </div>

        <div className="space-y-4 rounded-lg bg-muted/60 p-3">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="amcEnabled" className="cursor-pointer leading-5">
              Track annual maintenance (AMC)
            </Label>
            <Checkbox
              id="amcEnabled"
              checked={formData.amcEnabled}
              onCheckedChange={(checked) => handleToggleAmc(checked === true)}
            />
          </div>
          {formData.amcEnabled && (
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="amcStartDate">AMC Start Date</Label>
                <DatePicker
                  id="amcStartDate"
                  date={formData.amcStartDate}
                  setDate={(date) => handleInputChange("amcStartDate", date)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="amcEndDate">AMC End Date</Label>
                <DatePicker
                  id="amcEndDate"
                  date={formData.amcEndDate}
                  setDate={(date) => handleInputChange("amcEndDate", date)}
                  disabledDates={(date) => {
                    if (!formData.amcStartDate) return false;
                    const start = new Date(
                      formData.amcStartDate.getFullYear(),
                      formData.amcStartDate.getMonth(),
                      formData.amcStartDate.getDate(),
                    );
                    return date < start;
                  }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3 border-t pt-5">
          <Label htmlFor="description" className="flex items-center gap-2.5 text-base">
            <Info className="h-5 w-5 text-primary" />
            Additional notes
          </Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => handleInputChange("description", e.target.value)}
            placeholder="Add any context the team should know..."
            rows={4}
          />
        </div>
      </Card>

      <div className="col-span-full flex flex-wrap items-center justify-end gap-3 border-t pt-5">
        {dirty && <span className="mr-auto hidden text-sm text-muted-foreground sm:block">Unsaved changes</span>}
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="gap-2">
          <Save className="h-4 w-4" />
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
