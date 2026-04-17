import { useEffect, useState } from "react";

export function useRemote(loader, deps = []) {
  const [state, setState] = useState({ loading: true, data: null, error: "" });

  useEffect(() => {
    let alive = true;
    setState((current) => ({ ...current, loading: true, error: "" }));
    loader()
      .then((data) => {
        if (alive) setState({ loading: false, data, error: "" });
      })
      .catch((error) => {
        if (alive) setState({ loading: false, data: null, error: error.message });
      });
    return () => {
      alive = false;
    };
  }, deps);

  return state;
}
