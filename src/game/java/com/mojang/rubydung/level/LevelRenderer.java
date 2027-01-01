package com.mojang.rubydung.level;

import com.mojang.rubydung.HitResult;
import com.mojang.rubydung.Player;
import org.lwjgl.opengl.GL11;

public class LevelRenderer implements LevelListener {
	private static final int CHUNK_SIZE = 16;
	private static final int MAX_REBUILDS_PER_FRAME = 6;
	private static final float LAYER1_MAX_DIST_SQ = 56.0F * 56.0F;
	private Level level;
	private Chunk[] chunks;
	private Chunk[] visibleChunks;
	private int visibleCount = 0;
	private final Chunk[] dirtyQueue = new Chunk[MAX_REBUILDS_PER_FRAME];
	private final float[] dirtyDists = new float[MAX_REBUILDS_PER_FRAME];
	private int xChunks;
	private int yChunks;
	private int zChunks;
	Tesselator t = new Tesselator();

	public LevelRenderer(Level level) {
		this.level = level;
		level.addListener(this);
		this.xChunks = level.width / 16;
		this.yChunks = level.depth / 16;
		this.zChunks = level.height / 16;
		this.chunks = new Chunk[this.xChunks * this.yChunks * this.zChunks];
		this.visibleChunks = new Chunk[this.chunks.length];

		for(int x = 0; x < this.xChunks; ++x) {
			for(int y = 0; y < this.yChunks; ++y) {
				for(int z = 0; z < this.zChunks; ++z) {
					int x0 = x * 16;
					int y0 = y * 16;
					int z0 = z * 16;
					int x1 = (x + 1) * 16;
					int y1 = (y + 1) * 16;
					int z1 = (z + 1) * 16;
					if(x1 > level.width) {
						x1 = level.width;
					}

					if(y1 > level.depth) {
						y1 = level.depth;
					}

					if(z1 > level.height) {
						z1 = level.height;
					}

					this.chunks[(x + y * this.xChunks) * this.zChunks + z] = new Chunk(level, x0, y0, z0, x1, y1, z1);
				}
			}
		}

	}

	public void prepareFrame(Player player) {
		Chunk.rebuiltThisFrame = 0;
		Frustum frustum = Frustum.getFrustum();
		int vis = 0;
		int dirtyCount = 0;
		float px = player.x;
		float py = player.y;
		float pz = player.z;

		for(int i = 0; i < this.chunks.length; ++i) {
			Chunk chunk = this.chunks[i];
			if(frustum.cubeInFrustum(chunk.aabb)) {
				this.visibleChunks[vis++] = chunk;
				if(chunk.isDirty()) {
					float distSq = chunk.distanceToSqr(px, py, pz);
					if(dirtyCount < MAX_REBUILDS_PER_FRAME) {
						int pos = dirtyCount++;
						while(pos > 0 && distSq < this.dirtyDists[pos - 1]) {
							this.dirtyDists[pos] = this.dirtyDists[pos - 1];
							this.dirtyQueue[pos] = this.dirtyQueue[pos - 1];
							--pos;
						}
						this.dirtyDists[pos] = distSq;
						this.dirtyQueue[pos] = chunk;
					} else if(distSq < this.dirtyDists[MAX_REBUILDS_PER_FRAME - 1]) {
						int pos = MAX_REBUILDS_PER_FRAME - 1;
						while(pos > 0 && distSq < this.dirtyDists[pos - 1]) {
							this.dirtyDists[pos] = this.dirtyDists[pos - 1];
							this.dirtyQueue[pos] = this.dirtyQueue[pos - 1];
							--pos;
						}
						this.dirtyDists[pos] = distSq;
						this.dirtyQueue[pos] = chunk;
					}
				}
			}
		}

		this.visibleCount = vis;
		for(int i = 0; i < dirtyCount; ++i) {
			this.dirtyQueue[i].rebuildAll();
			this.dirtyQueue[i] = null;
		}
	}

	public void render(Player player, int layer) {
		GL11.glEnable(GL11.GL_TEXTURE_2D);
		GL11.glBindTexture(GL11.GL_TEXTURE_2D, Chunk.getTexture());
		if(layer == 1) {
			float px = player.x;
			float py = player.y;
			float pz = player.z;
			for(int i = 0; i < this.visibleCount; ++i) {
				Chunk chunk = this.visibleChunks[i];
				if(!chunk.isEmpty(1) && chunk.distanceToSqr(px, py, pz) <= LAYER1_MAX_DIST_SQ) {
					chunk.draw(1);
				}
			}
		} else {
			for(int i = 0; i < this.visibleCount; ++i) {
				Chunk chunk = this.visibleChunks[i];
				if(!chunk.isEmpty(0)) {
					chunk.draw(0);
				}
			}
		}
	}

	public void renderHit(HitResult h) {
		GL11.glEnable(GL11.GL_BLEND);
		GL11.glBlendFunc(GL11.GL_SRC_ALPHA, GL11.GL_ONE);
		GL11.glColor4f(1.0F, 1.0F, 1.0F, (float)Math.sin((double)System.currentTimeMillis() / 100.0D) * 0.2F + 0.4F);
		this.t.init();
		Tile.rock.renderFace(this.t, h.x, h.y, h.z, h.f);
		this.t.flush();
		GL11.glDisable(GL11.GL_BLEND);
	}

	public void setDirty(int x0, int y0, int z0, int x1, int y1, int z1) {
		x0 /= 16;
		x1 /= 16;
		y0 /= 16;
		y1 /= 16;
		z0 /= 16;
		z1 /= 16;
		if(x0 < 0) {
			x0 = 0;
		}

		if(y0 < 0) {
			y0 = 0;
		}

		if(z0 < 0) {
			z0 = 0;
		}

		if(x1 >= this.xChunks) {
			x1 = this.xChunks - 1;
		}

		if(y1 >= this.yChunks) {
			y1 = this.yChunks - 1;
		}

		if(z1 >= this.zChunks) {
			z1 = this.zChunks - 1;
		}

		for(int x = x0; x <= x1; ++x) {
			for(int y = y0; y <= y1; ++y) {
				for(int z = z0; z <= z1; ++z) {
					this.chunks[(x + y * this.xChunks) * this.zChunks + z].setDirty();
				}
			}
		}

	}

	public void tileChanged(int x, int y, int z) {
		this.setDirty(x - 1, y - 1, z - 1, x + 1, y + 1, z + 1);
	}

	public void lightColumnChanged(int x, int z, int y0, int y1) {
		this.setDirty(x - 1, y0 - 1, z - 1, x + 1, y1 + 1, z + 1);
	}

	public void allChanged() {
		this.setDirty(0, 0, 0, this.level.width, this.level.depth, this.level.height);
	}
}
