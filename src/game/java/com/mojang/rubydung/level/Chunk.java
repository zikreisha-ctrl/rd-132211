package com.mojang.rubydung.level;

import com.mojang.rubydung.Textures;
import com.mojang.rubydung.phys.AABB;
import org.lwjgl.opengl.GL11;

public class Chunk {
	public AABB aabb;
	public final Level level;
	public final int x0;
	public final int y0;
	public final int z0;
	public final int x1;
	public final int y1;
	public final int z1;
	public final float cx;
	public final float cy;
	public final float cz;
	private boolean dirty = true;
	private boolean[] empty = new boolean[]{true, true};
	private int lists = -1;
	private static int texture = Textures.loadTexture("/terrain.png", 9728);
	private static Tesselator t = new Tesselator();
	public static int rebuiltThisFrame = 0;
	public static int updates = 0;

	public Chunk(Level level, int x0, int y0, int z0, int x1, int y1, int z1) {
		this.level = level;
		this.x0 = x0;
		this.y0 = y0;
		this.z0 = z0;
		this.x1 = x1;
		this.y1 = y1;
		this.z1 = z1;
		this.cx = (float)(x0 + x1) * 0.5F;
		this.cy = (float)(y0 + y1) * 0.5F;
		this.cz = (float)(z0 + z1) * 0.5F;
		this.aabb = new AABB((float)x0, (float)y0, (float)z0, (float)x1, (float)y1, (float)z1);
		this.lists = GL11.glGenLists(2);
	}

	public static int getTexture() {
		return texture;
	}

	public boolean isDirty() {
		return this.dirty;
	}

	public boolean isEmpty(int layer) {
		return this.empty[layer];
	}

	public float distanceToSqr(float px, float py, float pz) {
		float dx = this.cx - px;
		float dy = this.cy - py;
		float dz = this.cz - pz;
		return dx * dx + dy * dy + dz * dz;
	}

	private void clearLayer(int layer) {
		if(!this.empty[layer]) {
			GL11.glNewList(this.lists + layer, GL11.GL_COMPILE);
			GL11.glEndList();
			this.empty[layer] = true;
		}
	}

	private boolean rebuildLayer(int layer) {
		++updates;
		++rebuiltThisFrame;
		int surfaceY = this.level.depth * 2 / 3;
		boolean anySolid = false;
		boolean hasGeometry = false;
		t.init();

		for(int y = this.y0; y < this.y1; ++y) {
			Tile tile = y != surfaceY ? Tile.grass : Tile.rock;
			for(int z = this.z0; z < this.z1; ++z) {
				for(int x = this.x0; x < this.x1; ++x) {
					if(this.level.isTile(x, y, z)) {
						anySolid = true;
						if(tile.render(t, this.level, layer, x, y, z)) {
							hasGeometry = true;
						}
					}
				}
			}
		}

		if(hasGeometry) {
			t.flushToList(this.lists + layer);
			this.empty[layer] = false;
		} else {
			t.flush();
			this.clearLayer(layer);
		}
		return anySolid;
	}

	public void rebuildAll() {
		this.dirty = false;
		boolean anySolid = this.rebuildLayer(0);
		if(anySolid) {
			this.rebuildLayer(1);
		} else {
			this.clearLayer(1);
		}
	}

	public void draw(int layer) {
		if(!this.empty[layer]) {
			GL11.glCallList(this.lists + layer);
		}
	}

	public void render(int layer) {
		if(this.dirty) {
			this.rebuildAll();
		}
		if(!this.empty[layer]) {
			GL11.glCallList(this.lists + layer);
		}
	}

	public void setDirty() {
		this.dirty = true;
	}
}
