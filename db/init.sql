CREATE TABLE IF NOT EXISTS items (
    id             VARCHAR(16)  PRIMARY KEY,
    name           VARCHAR(255) NOT NULL,
    description    TEXT         NOT NULL DEFAULT '',
    photo_filename VARCHAR(255) NOT NULL,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT name_not_empty CHECK (length(trim(name)) > 0)
);
