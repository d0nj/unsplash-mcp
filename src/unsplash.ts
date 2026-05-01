const UNSPLASH_BASE_URL = "https://api.unsplash.com";

export class UnsplashError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "UnsplashError";
  }
}

export class UnsplashClient {
  constructor(private readonly accessKey: string) {
    if (!accessKey) {
      throw new Error("UNSPLASH_ACCESS_KEY is required");
    }
  }

  async request<T = unknown>(
    path: string,
    params: Record<string, string | number | boolean | undefined> = {},
  ): Promise<T> {
    const url = new URL(
      path.startsWith("/") ? path : `/${path}`,
      UNSPLASH_BASE_URL,
    );
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }

    const res = await fetch(url, {
      headers: {
        Authorization: `Client-ID ${this.accessKey}`,
        "Accept-Version": "v1",
        Accept: "application/json",
      },
    });

    const text = await res.text();
    let body: unknown = text;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      // keep raw text
    }

    if (!res.ok) {
      throw new UnsplashError(
        `Unsplash API error ${res.status} ${res.statusText} for ${url.pathname}`,
        res.status,
        body,
      );
    }

    return body as T;
  }

  searchPhotos(params: {
    query: string;
    page?: number;
    per_page?: number;
    order_by?: "relevant" | "latest";
    collections?: string;
    content_filter?: "low" | "high";
    color?: string;
    orientation?: "landscape" | "portrait" | "squarish";
    lang?: string;
  }) {
    return this.request("/search/photos", params);
  }

  searchCollections(params: {
    query: string;
    page?: number;
    per_page?: number;
  }) {
    return this.request("/search/collections", params);
  }

  searchUsers(params: { query: string; page?: number; per_page?: number }) {
    return this.request("/search/users", params);
  }

  getRandomPhoto(params: {
    collections?: string;
    topics?: string;
    username?: string;
    query?: string;
    orientation?: "landscape" | "portrait" | "squarish";
    content_filter?: "low" | "high";
    count?: number;
  }) {
    return this.request("/photos/random", params);
  }

  getPhoto(id: string) {
    return this.request(`/photos/${encodeURIComponent(id)}`);
  }

  listPhotos(params: {
    page?: number;
    per_page?: number;
    order_by?: "latest" | "oldest" | "popular";
  }) {
    return this.request("/photos", params);
  }

  trackDownload(id: string) {
    return this.request(`/photos/${encodeURIComponent(id)}/download`);
  }

  getUser(username: string) {
    return this.request(`/users/${encodeURIComponent(username)}`);
  }

  listUserPhotos(
    username: string,
    params: {
      page?: number;
      per_page?: number;
      order_by?: "latest" | "oldest" | "popular" | "views" | "downloads";
      orientation?: "landscape" | "portrait" | "squarish";
    },
  ) {
    return this.request(
      `/users/${encodeURIComponent(username)}/photos`,
      params,
    );
  }

  listTopics(params: {
    ids?: string;
    page?: number;
    per_page?: number;
    order_by?: "featured" | "latest" | "oldest" | "position";
  }) {
    return this.request("/topics", params);
  }

  getTopic(idOrSlug: string) {
    return this.request(`/topics/${encodeURIComponent(idOrSlug)}`);
  }
}
