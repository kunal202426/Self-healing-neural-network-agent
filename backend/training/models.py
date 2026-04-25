"""
Model factory — creates PyTorch models for training.
Supports ResNet variants, simple CNNs, and MLPs for demonstration.
"""

import torch
import torch.nn as nn
import torchvision.models as tv_models


class SimpleCNN(nn.Module):
    """Lightweight CNN for fast local training / demo purposes."""

    def __init__(self, num_classes: int = 10):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(3, 32, 3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(2),
            nn.Conv2d(32, 64, 3, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(2),
            nn.Conv2d(64, 128, 3, padding=1),
            nn.BatchNorm2d(128),
            nn.ReLU(inplace=True),
            nn.AdaptiveAvgPool2d(4),
        )
        self.classifier = nn.Sequential(
            nn.Linear(128 * 4 * 4, 256),
            nn.ReLU(inplace=True),
            nn.Dropout(0.3),
            nn.Linear(256, num_classes),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = self.features(x)
        x = x.view(x.size(0), -1)
        return self.classifier(x)


class SimpleMLP(nn.Module):
    """Multi-layer perceptron — useful for demonstrating gradient issues."""

    def __init__(self, input_dim: int = 3072, num_classes: int = 10, depth: int = 8):
        super().__init__()
        layers = []
        dim = input_dim
        hidden = 256
        for i in range(depth):
            layers.append(nn.Linear(dim if i == 0 else hidden, hidden))
            layers.append(nn.ReLU(inplace=True))
        layers.append(nn.Linear(hidden, num_classes))
        self.net = nn.Sequential(*layers)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = x.view(x.size(0), -1)
        return self.net(x)


def create_model(name: str, num_classes: int = 10) -> nn.Module:
    """
    Factory function to create a model by name.

    Supported: resnet18, resnet34, resnet50, simple_cnn, simple_mlp
    """
    name = name.lower().strip()

    if name == "resnet18":
        model = tv_models.resnet18(weights=None, num_classes=num_classes)
        # Adapt first conv for 32×32 images (CIFAR)
        model.conv1 = nn.Conv2d(3, 64, 3, stride=1, padding=1, bias=False)
        model.maxpool = nn.Identity()
        return model

    elif name == "resnet34":
        model = tv_models.resnet34(weights=None, num_classes=num_classes)
        model.conv1 = nn.Conv2d(3, 64, 3, stride=1, padding=1, bias=False)
        model.maxpool = nn.Identity()
        return model

    elif name == "resnet50":
        model = tv_models.resnet50(weights=None, num_classes=num_classes)
        model.conv1 = nn.Conv2d(3, 64, 3, stride=1, padding=1, bias=False)
        model.maxpool = nn.Identity()
        return model

    elif name == "simple_cnn":
        return SimpleCNN(num_classes=num_classes)

    elif name == "simple_mlp":
        return SimpleMLP(num_classes=num_classes)

    else:
        raise ValueError(f"Unknown model: {name}. Use: resnet18, resnet34, resnet50, simple_cnn, simple_mlp")
