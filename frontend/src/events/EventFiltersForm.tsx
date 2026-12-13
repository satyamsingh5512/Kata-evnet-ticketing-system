import { type FormEvent, useState } from 'react';
import { EVENT_CATEGORIES } from '../api/types';
import { formatCategory } from '../lib/format';
import { Button } from '../ui/Button';
import { TextField } from '../ui/TextField';
import { emptyFilters, type EventFilters } from './filters';

interface EventFiltersFormProps {
  initialFilters?: EventFilters;
  onSearch: (filters: EventFilters) => void;
}

export function EventFiltersForm({ initialFilters = emptyFilters, onSearch }: EventFiltersFormProps) {
  const [draft, setDraft] = useState<EventFilters>(initialFilters);
  const [isExpandedOnMobile, setIsExpandedOnMobile] = useState(false);
  const update = (field: keyof EventFilters, value: string) => setDraft({ ...draft, [field]: value });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSearch(draft);
  }

  function handleClear() {
    setDraft(emptyFilters);
    onSearch(emptyFilters);
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="rounded-xl bg-card p-4 shadow-ticket">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <TextField
          label="Event name"
          className="flex-1"
          value={draft.name}
          onChange={(event) => update('name', event.target.value)}
        />
        <div className="flex gap-2">
          <Button type="submit" variant="primary" className="flex-1 sm:flex-none">
            Search
          </Button>
          <Button variant="secondary" onClick={handleClear}>
            Clear
          </Button>
          <Button
            variant="secondary"
            className="sm:hidden"
            aria-expanded={isExpandedOnMobile}
            aria-controls="more-filters"
            onClick={() => setIsExpandedOnMobile(!isExpandedOnMobile)}
          >
            Filters
          </Button>
        </div>
      </div>

      <div
        id="more-filters"
        className={`mt-3 grid-cols-2 gap-3 sm:grid sm:grid-cols-3 lg:grid-cols-6 ${isExpandedOnMobile ? 'grid' : 'hidden'}`}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-category" className="font-semibold">
            Category
          </label>
          <select
            id="filter-category"
            value={draft.category}
            onChange={(event) => update('category', event.target.value)}
            className="min-h-11 rounded-lg border border-line bg-card px-2"
          >
            <option value="">All</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {formatCategory(category)}
              </option>
            ))}
          </select>
        </div>
        <TextField label="Venue" value={draft.venue} onChange={(event) => update('venue', event.target.value)} />
        <TextField label="From" type="date" value={draft.from} onChange={(event) => update('from', event.target.value)} />
        <TextField label="To" type="date" value={draft.to} onChange={(event) => update('to', event.target.value)} />
        <TextField
          label="Min price (₹)"
          type="number"
          min="0"
          inputMode="numeric"
          value={draft.minPrice}
          onChange={(event) => update('minPrice', event.target.value)}
        />
        <TextField
          label="Max price (₹)"
          type="number"
          min="0"
          inputMode="numeric"
          value={draft.maxPrice}
          onChange={(event) => update('maxPrice', event.target.value)}
        />
      </div>
    </form>
  );
}
