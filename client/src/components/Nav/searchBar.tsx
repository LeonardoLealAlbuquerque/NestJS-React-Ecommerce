import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import s from "./Nav.module.css";

export default function SearchBar() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const currentSearch = searchParams.get("search") ?? "";
  const [query, setQuery] = useState(currentSearch);

  useEffect(() => {
    setQuery(currentSearch);
  }, [currentSearch]);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/home?search=${encodeURIComponent(trimmed)}`);
      return;
    }
    navigate("/home");
  };

  return (
    <form className={s.search} role="search" onSubmit={onSubmit}>
      <label className={s.searchLabel} htmlFor="header-search">
        Buscar produtos
      </label>
      <input
        id="header-search"
        className={s.searchInput}
        type="search"
        name="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar produtos"
        autoComplete="off"
      />
      <button className={s.searchBtn} type="submit">
        Buscar
      </button>
    </form>
  );
}
